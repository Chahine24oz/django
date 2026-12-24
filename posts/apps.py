from django.apps import AppConfig


def _configure_sqlite(sender, connection, **kwargs):
    if connection.vendor == 'sqlite':
        try:
            with connection.cursor() as cursor:
                cursor.execute('PRAGMA synchronous = NORMAL;')
                cursor.execute('PRAGMA temp_store = MEMORY;')
                cursor.execute('PRAGMA cache_size = -32000;')
                db_name = str(connection.settings_dict.get('NAME', ''))
                if db_name and ':memory:' not in db_name:
                    cursor.execute('PRAGMA journal_mode = WAL;')
        except Exception:
            pass


def _auto_start_local_https():
    import os
    import socket
    import subprocess
    import sys
    import threading
    from django.conf import settings

    if not settings.DEBUG or os.environ.get('COFFEDZ_HTTPS_CHILD'):
        return
    argv0 = (sys.argv[0] if sys.argv else '').lower()
    is_runserver = 'runserver' in sys.argv and os.environ.get('RUN_MAIN') == 'true'
    is_asgi_srv = ('daphne' in argv0 or 'uvicorn' in argv0)
    if not (is_runserver or is_asgi_srv):
        return

    https_port = int(os.environ.get('COFFEDZ_HTTPS_PORT', '8443'))
    run_https_path = settings.BASE_DIR / 'run_https.py'
    if not run_https_path.is_file():
        return

    def _spawn():
        try:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
                s.settimeout(0.3)
                if s.connect_ex(('127.0.0.1', https_port)) == 0:
                    return
            env = os.environ.copy()
            env['COFFEDZ_HTTPS_CHILD'] = '1'
            kwargs = {
                'cwd': str(settings.BASE_DIR),
                'env': env,
                'stdout': subprocess.DEVNULL,
                'stderr': subprocess.DEVNULL,
            }
            if os.name == 'nt':
                kwargs['creationflags'] = (
                    getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000)
                    | getattr(subprocess, 'DETACHED_PROCESS', 0x00000008)
                )
            else:
                kwargs['start_new_session'] = True
            subprocess.Popen([sys.executable, str(run_https_path)], **kwargs)
        except Exception:
            pass

    threading.Thread(target=_spawn, daemon=True).start()


class PostsConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'posts'

    def ready(self):
        import posts.signals  # noqa: F401
        from django.db.backends.signals import connection_created
        connection_created.connect(_configure_sqlite)
        _auto_start_local_https()