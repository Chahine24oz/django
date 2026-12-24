"""
Launch CoffeDZ over HTTPS + WSS on the local network so WebRTC video/audio calls
work seamlessly between laptops and mobile phones on the same Wi-Fi.

Usage:
    .\myenv\Scripts\python.exe run_https.py
"""
import datetime
import ipaddress
import os
import socket
import subprocess
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
CERTS_DIR = BASE_DIR / 'certs'
CERT_FILE = CERTS_DIR / 'dev_cert.pem'
KEY_FILE = CERTS_DIR / 'dev_key.pem'
PORT = int(os.environ.get('COFFEDZ_HTTPS_PORT', '8443'))


def get_local_ip() -> str:
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(('8.8.8.8', 80))
            return s.getsockname()[0]
    except Exception:
        return '127.0.0.1'


def ensure_self_signed_cert(local_ip: str) -> None:
    CERTS_DIR.mkdir(exist_ok=True)
    from cryptography import x509
    from cryptography.hazmat.primitives import hashes, serialization
    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.x509.oid import NameOID

    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    subject = issuer = x509.Name([
        x509.NameAttribute(NameOID.COMMON_NAME, 'CoffeDZ Local HTTPS'),
    ])
    san_entries = [
        x509.DNSName('localhost'),
        x509.IPAddress(ipaddress.ip_address('127.0.0.1')),
    ]
    try:
        ip_obj = ipaddress.ip_address(local_ip)
        if local_ip != '127.0.0.1':
            san_entries.append(x509.IPAddress(ip_obj))
    except ValueError:
        pass

    now = datetime.datetime.now(datetime.timezone.utc)
    cert = (
        x509.CertificateBuilder()
        .subject_name(subject)
        .issuer_name(issuer)
        .public_key(key.public_key())
        .serial_number(x509.random_serial_number())
        .not_valid_before(now - datetime.timedelta(minutes=5))
        .not_valid_after(now + datetime.timedelta(days=365))
        .add_extension(x509.SubjectAlternativeName(san_entries), critical=False)
        .sign(key, hashes.SHA256())
    )

    KEY_FILE.write_bytes(
        key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.TraditionalOpenSSL,
            encryption_algorithm=serialization.NoEncryption(),
        )
    )
    CERT_FILE.write_bytes(cert.public_bytes(serialization.Encoding.PEM))


def main() -> None:
    local_ip = get_local_ip()
    ensure_self_signed_cert(local_ip)

    cert_arg = str(CERT_FILE).replace('\\', '/')
    key_arg = str(KEY_FILE).replace('\\', '/')
    # Escape drive-letter colons for Twisted endpoint syntax on Windows
    if len(cert_arg) > 1 and cert_arg[1] == ':':
        cert_arg = cert_arg[0] + '\\:' + cert_arg[2:]
    if len(key_arg) > 1 and key_arg[1] == ':':
        key_arg = key_arg[0] + '\\:' + key_arg[2:]

    endpoint = f'ssl:{PORT}:interface=0.0.0.0:privateKey={key_arg}:certKey={cert_arg}'
    print('=' * 64)
    print('CoffeDZ HTTPS + WebRTC Server')
    print(f'  Laptop : https://127.0.0.1:{PORT}/')
    print(f'  Phone  : https://{local_ip}:{PORT}/')
    print('Note: Accept the self-signed certificate warning once on each device.')
    print('=' * 64)

    from daphne.cli import CommandLineInterface
    CommandLineInterface().run(['-e', endpoint, 'coffe_dz.asgi:application'])


if __name__ == '__main__':
    main()
