import json
import random

from django.contrib.auth.decorators import login_required
from django.db import models, transaction
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils import timezone
from django.utils.translation import get_language
from django.views.decorators.http import require_http_methods, require_POST

from posts.models import Friendship, create_notification
from .ludo_engine import AILevel, AIPlayer, GameValidationError, LudoGame
from . import spectators, worms_engine
from .models import GameMove, GamePlayer, GameRoom, GameState

BOT_NAMES = ['Bot Amine', 'Bot Lina', 'Bot Yacine', 'Bot Sara']
ALLOWED_EMOJIS = {'🔥', '😂', '😱', '👏', '😎', '🎲', '👑', '💥', '🐢', '😈', '😭', '🤝'}

BOT_CHAT_REPLIES = {
    'ar': {
        'greeting': [
            'أهلاً يا بطل! جهّز نفسك للخسارة بروح رياضية 😂🎲',
            'مرحباً! اليوم النرد في صفي، تذكّر كلامي 😎🔥',
            'يا هلا! اللعب النظيف حلو... لكن الأكل أحلى 😈',
        ],
        'laugh': [
            'اضحك الآن... الضحكة الأخيرة لي! 😂👑',
            'هههههههه النرد عامل فيلم كوميدي اليوم 🎬🎲',
            'ضحكتك حلوة بس قطعتك في خطر! 👀🔥',
        ],
        'threat': [
            'أوووه تهديد رسمي؟ أنا في الخانة الآمنة ما تقدرش تلمسني! 😎⭐',
            'تفضل حاول... قطعي سريعة مثل الصاروخ 🚀😂',
            'الانتقام طبق يُؤكل بارداً... وأنا جاهز! 😈🎲',
        ],
        'hurry': [
            'صبرك يا معلم! التخطيط الذكي يحتاج ثانية 🧠✨',
            'لا تستعجل... العجلة من الشيطان والـ 6 من الرحمن 😂🎲',
        ],
        'general': [
            'ركّز في الرقعة، المفاجأة جاية في الرمية الجاية! 👀🔥',
            'أحلى قعدة لودو وقهوة جزائرية ☕🎲',
            'يا سلام على الحماس! خلّي النرد يحكم بيننا 😎',
            'لو جبت 6 الحين، كل واحد يمسك قطعته! 😂💥',
            'لعبك نار اليوم والله! 👏🔥',
        ],
        'bot_capture': [
            'باي باي! تذكرة درجة أولى للقاعدة ✈️😂',
            'آسف يا صاحبي... لا أمزح، مش آسف أبداً! 😈💥',
            'أكلتها بالصحّة والراحة! 🍽️🔥',
        ],
        'bot_victim': [
            'لااااا! كنت على خطوة من الأمان! 😭💔',
            'سجّل عندك: الانتقام قادم لا محالة! 😤🔥',
            'خيانة عظمى في وضح النهار! 🚨😵‍💫',
        ],
        'bot_three_sixes': [
            'ثلاث ستات؟! العين صابتني يا جماعة! 😱👁️',
            'من الملك إلى الإفلاس في رمية واحدة 💀😂',
        ],
    },
    'fr': {
        'greeting': [
            'Salut ! Prêt pour une petite leçon de Ludo ? 😂🎲',
            'Bonjour ! Les dés sont de mon côté aujourd’hui 😎🔥',
        ],
        'laugh': [
            'Rira bien qui rira le dernier ! 😂👑',
            'Haha ce match est déjà légendaire ! 🎬🎲',
        ],
        'threat': [
            'Ouh là, j’ai presque peur… presque ! 😈⭐',
            'Attrape-moi si tu peux ! 🚀😂',
        ],
        'hurry': [
            'Patience, un grand stratège réfléchit ! 🧠✨',
        ],
        'general': [
            'Super partie autour d’un bon café ! ☕🎲',
            'Attention au prochain lancer de dé ! 👀🔥',
            'Bien joué, la tension monte ! 👏',
        ],
        'bot_capture': [
            'Retour à la maison, bon voyage ! ✈️😂',
            'Désolé… enfin pas vraiment ! 😈💥',
        ],
        'bot_victim': [
            'Noooon ! J’étais presque arrivé ! 😭💔',
            'La vengeance sera terrible ! 😤🔥',
        ],
        'bot_three_sixes': [
            'Trois 6 d’affilée ?! Trop de chance tue la chance ! 😱😂',
        ],
    },
    'en': {
        'greeting': [
            'Hey champ! Ready to lose with style? 😂🎲',
            'Welcome! The dice gods are on my side today 😎🔥',
        ],
        'laugh': [
            'Laugh now… we’ll see who laughs at the finish line! 😂👑',
            'Hahaha this match is pure comedy! 🎬🎲',
        ],
        'threat': [
            'Ooh big talk! Catch me if you can! 🚀😎',
            'Revenge? My pawns have turbo boosters! 😈🔥',
        ],
        'hurry': [
            'Hey, genius strategy takes a millisecond! 🧠✨',
        ],
        'general': [
            'Best Ludo & coffee vibes ever! ☕🎲',
            'Watch your back on the next roll! 👀🔥',
            'Nice vibes! May the luckiest dice win! 👏',
            'If I roll a 6 right now, nobody is safe! 😂💥',
        ],
        'bot_capture': [
            'First-class ticket back to base! Bon voyage! ✈️😂',
            'Sorry not sorry! 😈💥',
        ],
        'bot_victim': [
            'NOOOO! I was almost home! 😭💔',
            'Mark my words, revenge is coming! 😤🔥',
        ],
        'bot_three_sixes': [
            'Three 6s?! Too lucky to be legal! 😱😂',
        ],
    },
}


def _pick_bot_reply(lang: str, text: str) -> str:
    code = (lang or 'en')[:2]
    bank = BOT_CHAT_REPLIES.get(code, BOT_CHAT_REPLIES['en'])
    low = text.lower()
    if any(k in low for k in ['سلام', 'مرحبا', 'أهلا', 'اهلا', 'هاي', 'hello', 'hi', 'hey', 'salut', 'bonjour']):
        return random.choice(bank['greeting'])
    if any(k in low for k in ['هه', '😂', '🤣', 'haha', 'lol', 'mdr', 'lmao']):
        return random.choice(bank['laugh'])
    if any(k in low for k in ['انتقام', 'أكل', 'اكل', 'ويلك', 'جايك', 'revenge', 'kill', 'eat', 'get you', 'vengeance']):
        return random.choice(bank['threat'])
    if any(k in low for k in ['أسرع', 'اسرع', 'بسرعة', '🐢', 'hurry', 'fast', 'slow', 'vite']):
        return random.choice(bank['hurry'])
    return random.choice(bank['general'])


def _maybe_add_bot_event_banter(game: LudoGame, result, lang: str) -> None:
    """Occasionally drop witty AI banter in chat on dramatic events (captures, 3 sixes)."""
    if not result or not result.event:
        return
    ev = result.event
    code = (lang or 'en')[:2]
    bank = BOT_CHAT_REPLIES.get(code, BOT_CHAT_REPLIES['en'])
    now_str = timezone.localtime().strftime('%H:%M')

    if ev.get('message_key') == 'captured' and ev.get('captured'):
        attacker = game.get_player(ev['player_index'])
        victim_info = ev['captured'][0]
        victim = game.get_player(victim_info['player_index'])
        if attacker.is_bot:
            game.add_chat_message(attacker.player_index, random.choice(bank['bot_capture']), timestamp=now_str)
        elif victim.is_bot:
            game.add_chat_message(victim.player_index, random.choice(bank['bot_victim']), timestamp=now_str)
    elif ev.get('message_key') == 'three_consecutive_sixes':
        actor = game.get_player(ev['player_index'])
        if actor.is_bot:
            game.add_chat_message(actor.player_index, random.choice(bank['bot_three_sixes']), timestamp=now_str)


def get_theme(request):
    if request.user.is_authenticated:
        profile = getattr(request.user, 'profile', None)
        theme = getattr(profile, 'theme', 'dark') if profile else 'dark'
        if theme == 'auto':
            return 'dark'
        return theme
    return 'dark'


def _seats_for_start_color(player_count: int, preferred_seat: int = 0):
    preferred_seat = preferred_seat % 4
    if player_count == 2:
        return [preferred_seat, (preferred_seat + 2) % 4]
    if player_count == 3:
        return [preferred_seat, (preferred_seat + 1) % 4, (preferred_seat + 2) % 4]
    return [(preferred_seat + i) % 4 for i in range(4)]


def ludo3d_preview(request):
    """CoffeDZ LUDO 3D — Phase 2 Interactive Three.js 3D Scene Preview (visual prototype)."""
    return render(
        request,
        'games/ludo3d_preview.html',
        {
            'current_lang': get_language() or 'ar',
            'theme': get_theme(request),
        },
    )


def domino3d_game(request):
    """Dominoes 3D Café — Interactive Three.js Algerian Café Dominoes with Smart AI & Studio SFX."""
    return render(
        request,
        'games/domino3d.html',
        {
            'current_lang': get_language() or 'ar',
            'theme': get_theme(request),
        },
    )


def poker_game(request):
    """Royal Poker 2D — Standalone joyful artistic 2D Poker visual preview."""
    return render(
        request,
        'games/poker.html',
        {
            'current_lang': get_language() or 'ar',
            'theme': get_theme(request),
        },
    )


def brain_club(request):
    """Standalone Brain Club — Word & Visual Mind Arena."""
    return render(
        request,
        'games/brain_club.html',
        {
            'current_lang': get_language() or 'ar',
            'theme': get_theme(request),
        },
    )


def puzzles_hub(request):
    """Redirect legacy /games/puzzles/ to standalone /brain/ section."""
    return redirect('brain_club')


def pingpong_game(request):
    """Neon Ping Pong Arena - Smooth 60fps Ping Pong vs Smart AI Bot or Local Friend."""
    lang = get_language() or 'en'
    theme = get_theme(request)
    return render(
        request,
        'games/pingpong.html',
        {
            'current_lang': lang,
            'theme': theme,
        },
    )


def chess_game(request):
    """Royal Chess 2D - Professional 2D Chess with Full FIDE Rules, Smart Alpha-Beta AI & Pro FX."""
    lang = get_language() or 'en'
    theme = get_theme(request)
    return render(
        request,
        'games/chess.html',
        {
            'current_lang': lang,
            'theme': theme,
        },
    )


def billiards_game(request):
    """Royal 8-Ball Billiards 2D - Pro Physics, Precision Aiming, Spin Control, Smart AI & Studio Audio."""
    lang = get_language() or 'en'
    theme = get_theme(request)
    return render(
        request,
        'games/billiards.html',
        {
            'current_lang': lang,
            'theme': theme,
        },
    )


@login_required
def games_lobby(request):
    """Main gaming lobby page"""
    lang = get_language() or 'en'
    theme = get_theme(request)

    friendships = Friendship.objects.filter(
        models.Q(user1=request.user) | models.Q(user2=request.user)
    ).select_related('user1', 'user2')

    friends_list = []
    for fs in friendships:
        friend = fs.user2 if fs.user1 == request.user else fs.user1
        friends_list.append({'user': friend, 'friendship': fs})

    waiting_rooms = (
        GameRoom.objects.filter(
            status='waiting',
            game_type__in=['ludo', 'domino', 'poker', 'chess', 'billiards', 'pingpong'],
        )
        .exclude(players__user=request.user)
        .prefetch_related('players', 'created_by')
    )

    my_games = (
        GameRoom.objects.filter(
            players__user=request.user,
            game_type__in=['ludo', 'domino', 'poker', 'chess', 'billiards', 'pingpong'],
        )
        .prefetch_related('players', 'created_by')
        .distinct()
    )

    return render(
        request,
        'games/lobby_new.html',
        {
            'friends_list': friends_list,
            'waiting_rooms': waiting_rooms,
            'my_games': my_games,
            'current_lang': lang,
            'theme': theme,
        },
    )


@login_required
def create_room(request):
    """Create a new game room (supports vs_ai, local pass & play, and online multiplayer)."""
    if request.method == 'POST':
        mode = request.POST.get('mode', 'online')
        if mode not in ('online', 'vs_ai', 'local'):
            mode = 'online'

        game_type = request.POST.get('game_type', 'ludo')
        try:
            max_players = int(request.POST.get('max_players', 4))
        except (TypeError, ValueError):
            max_players = 4
        allowed_max = (2, 3, 4, 5) if game_type == 'poker' else ((2,) if game_type in ('chess', 'billiards', 'pingpong') else (2, 3, 4))
        if max_players not in allowed_max:
            max_players = 2 if game_type in ('chess', 'billiards', 'pingpong') else 4

        ai_level = request.POST.get('ai_level', 'medium')
        if ai_level not in ('easy', 'medium', 'hard'):
            ai_level = 'medium'

        try:
            preferred_seat = int(request.POST.get('player_color', 0)) % 4
        except (TypeError, ValueError):
            preferred_seat = 0

        if game_type in ('domino', 'poker', 'chess', 'billiards', 'pingpong'):
            default_name = f"{request.user.username}'s {game_type.title()}"
        else:
            default_name = (
                f"{request.user.username} vs AI"
                if mode == 'vs_ai'
                else (f"{request.user.username}'s Local Ludo" if mode == 'local' else f"{request.user.username}'s Ludo")
            )
        name = (request.POST.get('name') or default_name).strip()[:100] or default_name

        initial_status = 'playing' if mode in ('vs_ai', 'local') else 'waiting'

        room = GameRoom.objects.create(
            name=name,
            game_type=game_type,
            max_players=max_players,
            created_by=request.user,
            status=initial_status,
        )

        GamePlayer.objects.create(
            room=room,
            user=request.user,
            player_index=0,
            is_ready=True,
        )

        if game_type == 'ludo' and mode in ('vs_ai', 'local'):
            seats = _seats_for_start_color(max_players, preferred_seat)
            player_configs = []
            if mode == 'vs_ai':
                player_configs.append({
                    'seat_index': seats[0],
                    'color': LudoGame.COLORS[seats[0]],
                    'name': request.user.username,
                    'is_bot': False,
                })
                for idx in range(1, max_players):
                    seat = seats[idx]
                    player_configs.append({
                        'seat_index': seat,
                        'color': LudoGame.COLORS[seat],
                        'name': BOT_NAMES[(idx - 1) % len(BOT_NAMES)],
                        'is_bot': True,
                        'ai_level': ai_level,
                    })
            else:  # local pass & play
                for idx in range(max_players):
                    seat = seats[idx]
                    custom_name = (request.POST.get(f'local_name_{idx}') or '').strip()[:24]
                    fallback_name = request.user.username if idx == 0 else f"Player {idx + 1}"
                    player_configs.append({
                        'seat_index': seat,
                        'color': LudoGame.COLORS[seat],
                        'name': custom_name or fallback_name,
                        'is_bot': False,
                    })

            initial_state = LudoGame.create_initial_state(
                player_count=max_players,
                player_configs=player_configs,
                mode=mode,
            )
            GameState.objects.create(room=room, current_turn=0, data=initial_state)

        return redirect('game_room', room_id=room.id)

    return redirect('games_lobby')


@login_required
def game_room(request, room_id):
    """View a specific game room"""
    room = get_object_or_404(GameRoom, id=room_id)
    lang = get_language() or 'en'
    theme = get_theme(request)

    is_in_room = room.players.filter(user=request.user).exists()

    is_friend_with_creator = Friendship.objects.filter(
        models.Q(user1=request.user, user2=room.created_by)
        | models.Q(user1=room.created_by, user2=request.user)
    ).exists()

    player_count = room.players.count()
    empty_slots = range(player_count, room.max_players)
    is_host = room.created_by == request.user
    all_ready = room.players.filter(is_ready=True).count() == player_count and player_count >= 2

    if room.game_type in ('domino', 'poker', 'chess', 'billiards', 'pingpong') and room.status == 'playing':
        from .table_engine import serialize_table_for_player
        gp = room.players.filter(user=request.user).first()
        viewer_idx = gp.player_index if gp else -1
        raw_state = room.game_state.data if hasattr(room, 'game_state') else {}
        masked = serialize_table_for_player(room.game_type, raw_state, viewer_idx) if raw_state else {}
        tpl_map = {
            'domino': 'games/domino3d.html',
            'poker': 'games/poker.html',
            'chess': 'games/chess.html',
            'billiards': 'games/billiards.html',
            'pingpong': 'games/pingpong.html',
        }
        return render(
            request,
            tpl_map[room.game_type],
            {
                'room': room,
                'online_mode': True,
                'your_player_index': viewer_idx,
                'initial_table_state': masked,
                'current_lang': lang,
                'theme': theme,
            },
        )

    game_players_meta = []
    game_mode = 'online'
    if room.game_type == 'ludo':
        try:
            gs = room.game_state
            game = LudoGame.from_dict(gs.data)
            game_mode = game.mode
            game_players_meta = [p.to_dict() for p in game.players]
        except GameState.DoesNotExist:
            pass

    friendships = Friendship.objects.filter(
        models.Q(user1=request.user) | models.Q(user2=request.user)
    ).select_related('user1', 'user2')
    room_member_ids = set(room.players.values_list('user_id', flat=True))
    friends_list = []
    for fs in friendships:
        friend = fs.user2 if fs.user1 == request.user else fs.user1
        friends_list.append({
            'user': friend,
            'already_in_room': friend.id in room_member_ids,
        })

    return render(
        request,
        'games/room_new.html',
        {
            'room': room,
            'is_in_room': is_in_room,
            'is_spectator': (not is_in_room and room.status == 'playing'),
            'spectators_info': spectators.get_spectators(room.id),
            'is_host': is_host,
            'all_ready': all_ready,
            'is_friend_with_creator': is_friend_with_creator,
            'empty_slots': empty_slots,
            'game_mode': game_mode,
            'game_players_meta': game_players_meta,
            'friends_list': friends_list,
            'current_lang': lang,
            'theme': theme,
        },
    )


@login_required
def join_room(request, room_id):
    """Join a game room"""
    room = get_object_or_404(GameRoom, id=room_id)

    if room.status != 'waiting':
        return redirect('games_lobby')

    if room.players.filter(user=request.user).exists():
        return redirect('game_room', room_id=room.id)

    if room.is_full():
        return redirect('games_lobby')

    player_index = room.players.count()
    GamePlayer.objects.create(
        room=room,
        user=request.user,
        player_index=player_index,
        is_ready=True,
    )

    create_notification(
        recipient=room.created_by,
        actor=request.user,
        verb='game_join',
        text=room.name,
        target_url=reverse('game_room', args=[room.id]),
    )

    return redirect('game_room', room_id=room.id)


@login_required
def leave_room(request, room_id):
    """Leave a game room"""
    room = get_object_or_404(GameRoom, id=room_id)
    player = room.players.filter(user=request.user).first()

    if player:
        player.delete()

        remaining = list(room.players.order_by('player_index', 'joined_at'))
        if not remaining:
            room.delete()
        else:
            if room.status == 'waiting':
                for idx, p in enumerate(remaining):
                    if p.player_index != idx:
                        p.player_index = idx
                        p.save(update_fields=['player_index'])
            if room.created_by == request.user:
                room.created_by = remaining[0].user
                room.save(update_fields=['created_by'])

    return redirect('games_lobby')


@login_required
def start_game(request, room_id):
    """Start the game when players are ready, or optionally fill remaining seats with AI bots."""
    room = get_object_or_404(GameRoom, id=room_id)

    if not room.players.filter(user=request.user).exists():
        return redirect('game_room', room_id=room.id)

    if room.created_by != request.user:
        return redirect('game_room', room_id=room.id)

    fill_bots = request.POST.get('fill_bots') == '1'
    ai_level = request.POST.get('ai_level', 'medium')
    if ai_level not in ('easy', 'medium', 'hard'):
        ai_level = 'medium'

    players_qs = list(room.players.select_related('user').order_by('player_index'))
    human_count = len(players_qs)
    all_ready = all(p.is_ready for p in players_qs)

    can_start_online = all_ready and human_count >= 2
    can_start_with_bots = fill_bots and all_ready and human_count >= 1

    if can_start_online or can_start_with_bots:
        room.status = 'playing'
        room.save(update_fields=['status'])

        if room.game_type == 'ludo':
            GameState.objects.filter(room=room).delete()

            total_players = room.max_players if fill_bots else human_count
            total_players = max(2, min(4, total_players))
            seats = LudoGame.default_seats(total_players)

            player_configs = []
            for idx, gp in enumerate(players_qs):
                if gp.player_index != idx:
                    gp.player_index = idx
                    gp.save(update_fields=['player_index'])
                seat = seats[idx]
                player_configs.append({
                    'seat_index': seat,
                    'color': LudoGame.COLORS[seat],
                    'name': gp.user.username,
                    'is_bot': False,
                })

            bot_num = 0
            while len(player_configs) < total_players:
                seat = seats[len(player_configs)]
                player_configs.append({
                    'seat_index': seat,
                    'color': LudoGame.COLORS[seat],
                    'name': BOT_NAMES[bot_num % len(BOT_NAMES)],
                    'is_bot': True,
                    'ai_level': ai_level,
                })
                bot_num += 1

            mode = 'vs_ai' if (fill_bots and human_count == 1) else 'online'
            initial_state = LudoGame.create_initial_state(
                player_count=total_players,
                player_configs=player_configs,
                mode=mode,
            )

            GameState.objects.create(room=room, current_turn=0, data=initial_state)

        elif room.game_type in ('domino', 'poker', 'chess', 'billiards', 'pingpong'):
            from .table_engine import init_table_state
            GameState.objects.filter(room=room).delete()
            players_meta = []
            for idx, gp in enumerate(players_qs):
                if gp.player_index != idx:
                    gp.player_index = idx
                    gp.save(update_fields=['player_index'])
                players_meta.append({'user_id': gp.user_id, 'name': gp.user.username})
            initial_state = init_table_state(room.game_type, players_meta)
            GameState.objects.create(room=room, current_turn=initial_state.get('current_turn', 0), data=initial_state)

    return redirect('game_room', room_id=room.id)


@login_required
def toggle_ready(request, room_id):
    """Toggle player ready status"""
    room = get_object_or_404(GameRoom, id=room_id)
    player = room.players.filter(user=request.user).first()

    if player and room.status == 'waiting':
        player.is_ready = not player.is_ready
        player.save(update_fields=['is_ready'])

    return redirect('game_room', room_id=room.id)


def _build_state_response(room, game: LudoGame, your_player_index, result=None, broadcast=True):
    ui_state = game.to_ui_state()
    payload = {
        'status': 'ok',
        'room_status': room.status,
        'mode': game.mode,
        'your_player_index': your_player_index,
        'current_turn': game.current_player,
        'data': ui_state,
        'winner': game.winner,
        'rankings': game.rankings,
        'valid_moves': result.valid_moves if result is not None else ui_state['valid_moves'],
        'message': result.message if result is not None else None,
        'event': result.event if result is not None else ui_state.get('last_event'),
    }
    if broadcast:
        from posts.realtime import broadcast_to_group
        broadcast_to_group(f'ludo_room_{room.id}', 'ludo_update', payload)
    return JsonResponse(payload)


@login_required
@require_http_methods(["POST"])
def api_make_move(request, room_id):
    """API endpoint for human players to roll dice or move a token."""
    room = get_object_or_404(GameRoom, id=room_id)

    if room.status != 'playing':
        return JsonResponse({'status': 'error', 'message': 'Game not in progress'})

    try:
        data = json.loads(request.body)
        move_type = data.get('move_type')
        move_data = data.get('data', {})

        with transaction.atomic():
            try:
                game_state = GameState.objects.get(room=room)
            except GameState.DoesNotExist:
                return JsonResponse({'status': 'error', 'message': 'No game state'})

            if room.game_type != 'ludo':
                return JsonResponse({'status': 'error', 'message': 'Unsupported game type'})

            game = LudoGame.from_dict(game_state.data)
            user_player = room.players.filter(user=request.user).first()
            if not user_player:
                return JsonResponse({'status': 'error', 'message': 'Not in this room'})

            if game.mode == 'local':
                # Single device pass-and-play: room member controls whichever human turn is active
                acting_index = game.current_player
                if game.get_player(acting_index).is_bot:
                    return JsonResponse({'status': 'error', 'message': 'Bot turn'})
            else:
                acting_index = user_player.player_index
                if acting_index != game.current_player:
                    return JsonResponse({'status': 'error', 'message': 'Not your turn'})
                if game.get_player(acting_index).is_bot:
                    return JsonResponse({'status': 'error', 'message': 'Bot turn'})

            if move_type == 'roll':
                result = game.roll_dice(acting_index)
            elif move_type == 'move_piece':
                piece_index = move_data.get('piece_index')
                try:
                    piece_index = int(piece_index)
                except (TypeError, ValueError):
                    return JsonResponse({'status': 'error', 'message': 'Invalid token index'})
                result = game.move_token(acting_index, piece_index)
            elif move_type == 'resolve_capture':
                do_capture = bool(move_data.get('do_capture', True))
                result = game.resolve_capture(acting_index, do_capture=do_capture)
            else:
                return JsonResponse({'status': 'error', 'message': 'Unknown action'})

            game_state.data = game.to_dict()
            game_state.current_turn = game.current_player
            game_state.save()

            GameMove.objects.create(
                room=room,
                player=user_player,
                move_type=move_type,
                data={**move_data, 'acting_index': acting_index},
            )

            if game.winner is not None:
                room.status = 'finished'
                room.save(update_fields=['status'])

        your_idx = game.current_player if game.mode == 'local' else user_player.player_index
        return _build_state_response(room, game, your_idx, result=result)

    except json.JSONDecodeError:
        return JsonResponse({'status': 'error', 'message': 'Invalid JSON'})
    except GameValidationError as e:
        return JsonResponse({'status': 'error', 'message': str(e)})
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)})


@login_required
@require_http_methods(["POST"])
def api_ai_step(request, room_id):
    """Execute one atomic step (roll OR move) for the currently active AI bot."""
    room = get_object_or_404(GameRoom, id=room_id, game_type='ludo')

    if room.status != 'playing':
        return JsonResponse({'status': 'error', 'message': 'Game not in progress'})

    user_player = room.players.filter(user=request.user).first()
    if not user_player:
        return JsonResponse({'status': 'error', 'message': 'Spectators cannot trigger AI steps'}, status=403)

    try:
        with transaction.atomic():
            game_state = GameState.objects.select_for_update().get(room=room)
            game = LudoGame.from_dict(game_state.data)

            if not game.is_bot_turn():
                your_idx = game.current_player if game.mode == 'local' else user_player.player_index
                return _build_state_response(room, game, your_idx, broadcast=False)

            bot_index = game.current_player
            bot_player = game.get_player(bot_index)

            if game.dice.value is None:
                result = game.roll_dice(bot_index)
            else:
                ai = AIPlayer(bot_index, level=bot_player.ai_level or AILevel.Medium)
                chosen_token = ai.choose_move(game)
                if chosen_token is None:
                    # Fallback safety if somehow no moves exist
                    game.dice.value = None
                    game.current_player = game.advance_turn()
                    result = None
                else:
                    result = game.move_token(bot_index, chosen_token, auto_capture=True)

            game_state.data = game.to_dict()
            game_state.current_turn = game.current_player
            game_state.save()

            if game.winner is not None:
                room.status = 'finished'
                room.save(update_fields=['status'])

        your_idx = game.current_player if game.mode == 'local' else user_player.player_index
        return _build_state_response(room, game, your_idx, result=result)

    except GameState.DoesNotExist:
        return JsonResponse({'status': 'error', 'message': 'No game state'})
    except GameValidationError as e:
        return JsonResponse({'status': 'error', 'message': str(e)})
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)})


@login_required
@require_http_methods(["POST"])
def api_rematch(request, room_id):
    """Reset the match with the same players/bots for an instant rematch."""
    room = get_object_or_404(GameRoom, id=room_id, game_type='ludo')
    user_player = room.players.filter(user=request.user).first()
    if not user_player:
        return JsonResponse({'status': 'error', 'message': 'Spectators cannot rematch'}, status=403)
    if room.status != 'finished' and room.created_by_id != request.user.id:
        return JsonResponse({'status': 'error', 'message': 'Match is not finished'}, status=403)

    try:
        with transaction.atomic():
            old_state = GameState.objects.select_for_update().get(room=room)
            old_game = LudoGame.from_dict(old_state.data)

            player_configs = [
                {
                    'seat_index': p.seat_index,
                    'color': p.color,
                    'name': p.name,
                    'is_bot': p.is_bot,
                    'ai_level': p.ai_level,
                }
                for p in old_game.players
            ]

            new_game = LudoGame(
                player_count=len(player_configs),
                player_configs=player_configs,
                mode=old_game.mode,
            )
            old_state.data = new_game.to_dict()
            old_state.current_turn = 0
            old_state.save()

            room.status = 'playing'
            room.save(update_fields=['status'])

        your_idx = 0 if new_game.mode == 'local' else user_player.player_index
        return _build_state_response(room, new_game, your_idx)

    except GameState.DoesNotExist:
        return JsonResponse({'status': 'error', 'message': 'No game state'})
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)})


@login_required
@require_http_methods(["POST"])
def api_react(request, room_id):
    """Send a quick emoji reaction to the room."""
    room = get_object_or_404(GameRoom, id=room_id, game_type='ludo')
    user_player = room.players.filter(user=request.user).first()
    if not user_player:
        return JsonResponse({'status': 'error', 'message': 'Spectators cannot react'}, status=403)

    try:
        payload = json.loads(request.body)
        emoji = str(payload.get('emoji', '')).strip()
        if emoji not in ALLOWED_EMOJIS:
            return JsonResponse({'status': 'error', 'message': 'Invalid emoji'})

        with transaction.atomic():
            game_state = GameState.objects.select_for_update().get(room=room)
            game = LudoGame.from_dict(game_state.data)
            sender_idx = game.current_player if game.mode == 'local' else user_player.player_index
            reaction = game.add_reaction(sender_idx, emoji)
            game_state.data = game.to_dict()
            game_state.save()

        from posts.realtime import broadcast_to_group
        broadcast_to_group(f'ludo_room_{room.id}', 'ludo_update', {
            'room_status': room.status,
            'mode': game.mode,
            'current_turn': game.current_player,
            'data': game.to_ui_state(),
        })
        return JsonResponse({'status': 'ok', 'reaction': reaction})
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)})


@login_required
@require_http_methods(["POST"])
def api_chat(request, room_id):
    """Send a live chat message to other players in the Ludo room (with playful AI banter)."""
    room = get_object_or_404(GameRoom, id=room_id)
    user_player = room.players.filter(user=request.user).first()
    is_spectator = False
    if not user_player:
        if room.status == 'playing':
            is_spectator = True
        else:
            return JsonResponse({'status': 'error', 'message': 'Not in this room'})

    try:
        payload = json.loads(request.body)
        text = str(payload.get('text', '')).strip()
        if not text:
            return JsonResponse({'status': 'error', 'message': 'Empty message'})
        text = text[:200]

        now_str = timezone.localtime().strftime('%H:%M')
        lang = get_language() or 'en'

        with transaction.atomic():
            game_state = GameState.objects.get(room=room)
            game = LudoGame.from_dict(game_state.data)
            sender_idx = game.current_player if game.mode == 'local' else user_player.player_index
            msg = game.add_chat_message(sender_idx, text, timestamp=now_str)

            # In rooms with AI bots, occasionally have a bot banter back playfully!
            bot_reply = None
            bots = [p for p in game.players if p.is_bot]
            if bots and (game.mode == 'vs_ai' or random.random() < 0.7):
                responder = random.choice(bots)
                reply_text = _pick_bot_reply(lang, text)
                bot_reply = game.add_chat_message(responder.player_index, reply_text, timestamp=now_str)

            game_state.data = game.to_dict()
            game_state.save()

        from posts.realtime import broadcast_to_group
        broadcast_to_group(f'ludo_room_{room.id}', 'ludo_update', {
            'room_status': room.status,
            'mode': game.mode,
            'current_turn': game.current_player,
            'data': game.to_ui_state(),
        })
        return JsonResponse({
            'status': 'ok',
            'message': msg,
            'bot_reply': bot_reply,
            'chat_messages': game.chat_messages[-60:],
        })
    except GameState.DoesNotExist:
        return JsonResponse({'status': 'error', 'message': 'No game state'})
    except Exception as e:
        return JsonResponse({'status': 'error', 'message': str(e)})


@login_required
def api_get_game_state(request, room_id):
    """API endpoint to get current game or waiting-room state."""
    room = get_object_or_404(GameRoom, id=room_id)

    user_player = room.players.filter(user=request.user).first()
    is_spectator = False
    if not user_player:
        if room.status == 'playing':
            is_spectator = True
        else:
            return JsonResponse({'status': 'error', 'message': 'Not in this room'})

    if room.status == 'waiting':
        waiting_players = [
            {
                'username': p.user.username,
                'player_index': p.player_index,
                'is_ready': p.is_ready,
                'is_host': p.user_id == room.created_by_id,
            }
            for p in room.players.select_related('user').order_by('player_index')
        ]
        return JsonResponse({
            'status': 'ok',
            'room_status': room.status,
            'max_players': room.max_players,
            'waiting_players': waiting_players,
            'all_ready': all(p['is_ready'] for p in waiting_players) and len(waiting_players) >= 2,
            'your_player_index': user_player.player_index,
            'current_turn': 0,
            'winner': None,
            'rankings': [],
            'data': {'pieces': {}, 'valid_moves': []},
        })

    try:
        game_state = room.game_state
        game = LudoGame.from_dict(game_state.data)
        if is_spectator:
            your_idx = -1
        else:
            your_idx = game.current_player if game.mode == 'local' else user_player.player_index
        resp = _build_state_response(room, game, your_idx, broadcast=False)
        payload = json.loads(resp.content.decode('utf-8'))
        payload['is_spectator'] = is_spectator
        payload['spectators'] = spectators.get_spectators(room.id)
        return JsonResponse(payload)
    except GameState.DoesNotExist:
        return JsonResponse({
            'status': 'ok',
            'room_status': room.status,
            'current_turn': 0,
            'your_player_index': -1 if is_spectator else user_player.player_index,
            'is_spectator': is_spectator,
            'spectators': spectators.get_spectators(room.id),
            'winner': None,
            'rankings': [],
            'data': {'pieces': {}, 'valid_moves': []},
        })



def _user_avatar_url(user) -> str:
    try:
        pic = user.profile.picture
        if pic and pic.name and pic.name != 'default_avatar.png':
            return pic.url
    except Exception:
        pass
    return ''



# =============================================================================
# CoffeDZ Worms — 2-4 Player Online Artillery (WebSockets + Destructible Terrain)
# =============================================================================
WORMS_BOT_NAMES = ['Bot Bazooka', 'Bot Crater', 'Bot Viper', 'Bot Mortar']


def _build_worms_players_spec(room: GameRoom, fill_bots: bool = False):
    humans = list(room.players.select_related('user', 'user__profile').order_by('player_index'))
    specs = [
        {
            'name': gp.user.username,
            'user_id': gp.user_id,
            'avatar': _user_avatar_url(gp.user),
            'is_bot': False,
        }
        for gp in humans[:4]
    ]
    if fill_bots:
        bi = 0
        while len(specs) < room.max_players:
            specs.append({
                'name': WORMS_BOT_NAMES[bi % len(WORMS_BOT_NAMES)],
                'user_id': None,
                'avatar': '',
                'is_bot': True,
            })
            bi += 1
    return specs


@login_required
def worms_lobby(request):
    """CoffeDZ Worms Lobby: Create 2-4P rooms, pick map, join open rooms, view match history."""
    lang = get_language() or 'en'
    theme = get_theme(request)

    waiting_rooms = (
        GameRoom.objects.filter(game_type='worms', status='waiting')
        .exclude(players__user=request.user)
        .select_related('created_by')
        .prefetch_related('players__user')
    )
    my_active = (
        GameRoom.objects.filter(game_type='worms', players__user=request.user)
        .exclude(status='finished')
        .select_related('created_by')
        .prefetch_related('players__user')
        .distinct()[:10]
    )
    history = []
    for r in (
        GameRoom.objects.filter(game_type='worms', status='finished', players__user=request.user)
        .select_related('game_state')
        .order_by('-updated_at')[:10]
    ):
        st = (r.game_state.data or {}) if hasattr(r, 'game_state') else {}
        teams = st.get('teams', [])
        wt = st.get('winner_team')
        winner_name = teams[wt]['name'] if isinstance(wt, int) and 0 <= wt < len(teams) else 'Draw'
        won_by_me = isinstance(wt, int) and 0 <= wt < len(teams) and teams[wt].get('user_id') == request.user.id
        history.append({
            'room_id': r.id,
            'name': r.name,
            'map_label': worms_engine.MAPS.get(st.get('map_id', 'meadow'), {}).get('label', 'Meadow'),
            'winner_name': winner_name,
            'won_by_me': won_by_me,
            'teams_count': len(teams),
            'updated_at': r.updated_at,
        })

    return render(
        request,
        'games/worms_lobby.html',
        {
            'waiting_rooms': waiting_rooms,
            'my_active': my_active,
            'history': history,
            'maps': worms_engine.MAPS,
            'current_lang': lang,
            'theme': theme,
        },
    )


@login_required
@require_http_methods(['POST'])
def worms_create(request):
    """Create a 2-4 player Worms room (Online Waiting Room or Instant vs AI Bots)."""
    mode = request.POST.get('mode', 'online')
    if mode not in ('online', 'vs_ai'):
        mode = 'online'
    try:
        max_players = int(request.POST.get('max_players', 4))
    except (TypeError, ValueError):
        max_players = 4
    if max_players not in (2, 3, 4):
        max_players = 4

    map_id = request.POST.get('map_id', 'meadow')
    if map_id not in worms_engine.MAPS:
        map_id = 'meadow'

    ai_level = request.POST.get('ai_level', 'medium')
    if ai_level not in ('easy', 'medium', 'hard'):
        ai_level = 'medium'

    default_name = f"{request.user.username}'s Worms Battle"
    name = (request.POST.get('name') or default_name).strip()[:100] or default_name

    with transaction.atomic():
        room = GameRoom.objects.create(
            name=name,
            game_type='worms',
            max_players=max_players,
            created_by=request.user,
            status='playing' if mode == 'vs_ai' else 'waiting',
        )
        GamePlayer.objects.create(room=room, user=request.user, player_index=0, is_ready=True)
        if mode == 'vs_ai':
            specs = _build_worms_players_spec(room, fill_bots=True)
            state_data = worms_engine.create_initial_state(specs, map_id=map_id, mode='vs_ai', ai_level=ai_level)
            GameState.objects.create(room=room, current_turn=0, data=state_data)
        else:
            GameState.objects.create(
                room=room,
                current_turn=0,
                data={'status': 'waiting', 'mode': 'online', 'map_id': map_id, 'ai_level': ai_level},
            )

    return redirect('worms_room', room_id=room.id)


@login_required
def worms_join(request, room_id):
    """Join an open 2-4 player Worms waiting room."""
    room = get_object_or_404(GameRoom, id=room_id, game_type='worms')
    if room.players.filter(user=request.user).exists():
        return redirect('worms_room', room_id=room.id)
    if room.status != 'waiting' or room.is_full():
        return redirect('worms_lobby')

    with transaction.atomic():
        next_idx = room.players.count()
        GamePlayer.objects.create(room=room, user=request.user, player_index=next_idx, is_ready=True)

    create_notification(
        recipient=room.created_by,
        actor=request.user,
        verb='game_join',
        text=f"🐛 Worms: {room.name}",
        target_url=reverse('worms_room', args=[room.id]),
    )
    return redirect('worms_room', room_id=room.id)


@login_required
@require_http_methods(['POST'])
def worms_start(request, room_id):
    """Host starts the Worms room (humans-only if >= 2, or fills open seats with AI bots)."""
    room = get_object_or_404(GameRoom, id=room_id, game_type='worms')
    if room.created_by_id != request.user.id or room.status != 'waiting':
        return redirect('worms_room', room_id=room.id)

    fill_bots = request.POST.get('fill_bots') == '1'
    if room.players.count() < 2:
        fill_bots = True

    with transaction.atomic():
        gs, _ = GameState.objects.get_or_create(room=room, defaults={'current_turn': 0, 'data': {}})
        map_id = (gs.data or {}).get('map_id', 'meadow')
        ai_level = (gs.data or {}).get('ai_level', 'medium')
        specs = _build_worms_players_spec(room, fill_bots=fill_bots)
        state_data = worms_engine.create_initial_state(specs, map_id=map_id, mode='online', ai_level=ai_level)
        gs.data = state_data
        gs.current_turn = 0
        gs.save(update_fields=['data', 'current_turn', 'updated_at'])
        room.status = 'playing'
        room.save(update_fields=['status', 'updated_at'])

    return redirect('worms_room', room_id=room.id)


@login_required
def worms_room(request, room_id):
    """Render Worms waiting room or live 2D destructible artillery battlefield."""
    lang = get_language() or 'en'
    theme = get_theme(request)
    room = get_object_or_404(GameRoom, id=room_id, game_type='worms')

    user_player = room.players.filter(user=request.user).first()
    is_spectator = False
    if not user_player:
        if room.status == 'playing':
            is_spectator = True
        elif room.status == 'waiting' and not room.is_full():
            return redirect('worms_join', room_id=room.id)
        else:
            return redirect('worms_lobby')

    players = list(room.players.select_related('user').order_by('player_index'))
    return render(
        request,
        'games/worms.html',
        {
            'room': room,
            'players': players,
            'user_player': user_player,
            'is_spectator': is_spectator,
            'spectators_info': spectators.get_spectators(room.id),
            'is_host': (not is_spectator and room.created_by_id == request.user.id),
            'worms_constants_json': json.dumps(worms_engine.get_constants_payload()),
            'current_lang': lang,
            'theme': theme,
        },
    )


@login_required
@require_http_methods(['POST'])
def worms_leave(request, room_id):
    room = get_object_or_404(GameRoom, id=room_id, game_type='worms')
    deleted, _ = room.players.filter(user=request.user).delete()
    if not deleted:
        return redirect('worms_lobby')
    remaining = list(room.players.order_by('joined_at'))
    if not remaining or (room.status == 'waiting' and room.created_by_id == request.user.id):
        room.delete()
    else:
        if room.status == 'waiting':
            for i, gp in enumerate(remaining):
                if gp.player_index != i:
                    gp.player_index = i
                    gp.save(update_fields=['player_index'])
        if room.created_by_id == request.user.id:
            room.created_by = remaining[0].user
            room.save(update_fields=['created_by'])
    return redirect('worms_lobby')


@login_required
def worms_api_state(request, room_id):
    """HTTP fallback GET state for Worms (supports live read-only spectators)."""
    room = get_object_or_404(GameRoom, id=room_id, game_type='worms')
    user_player = room.players.filter(user=request.user).first()
    is_spectator = False
    if not user_player:
        if room.status == 'playing':
            is_spectator = True
        else:
            return JsonResponse({'status': 'error', 'message': 'Not in this room'}, status=403)
    gs, _ = GameState.objects.get_or_create(room=room, defaults={'current_turn': 0, 'data': {}})
    return JsonResponse({
        'status': 'ok',
        'room_status': room.status,
        'your_team': -1 if is_spectator else user_player.player_index,
        'is_spectator': is_spectator,
        'spectators': spectators.get_spectators(room.id),
        'state': gs.data,
    })


def _serialize_live_streams():
    """Build rich live-stream cards for all currently playing Ludo & Worms matches."""
    rooms = (
        GameRoom.objects.filter(status='playing', game_type__in=['ludo', 'worms'])
        .select_related('created_by')
        .prefetch_related('players__user')
        .order_by('-updated_at')[:24]
    )
    streams = []
    for r in rooms:
        spec = spectators.get_spectators(r.id)
        gs_data = {}
        try:
            gs_data = r.game_state.data or {}
        except GameState.DoesNotExist:
            pass

        if r.game_type == 'ludo':
            watch_url = reverse('game_room', args=[r.id])
            game_label_ar = 'لودو الملكي 3D'
            game_label_en = 'Royal Ludo 3D'
            icon = 'fa-crown'
            raw_players = gs_data.get('players', [])
            participants = [
                {
                    'name': p.get('name', 'Player'),
                    'color': p.get('color', 'red'),
                    'is_bot': bool(p.get('is_bot', False)),
                }
                for p in raw_players
            ]
            meta_text = f"{len(participants)} لاعبين"
        else:
            watch_url = reverse('worms_room', args=[r.id])
            game_label_ar = 'ديدان CoffeDZ · Worms'
            game_label_en = 'CoffeDZ Worms 2D'
            icon = 'fa-crosshairs'
            raw_teams = gs_data.get('teams', [])
            participants = [
                {
                    'name': t.get('name', 'Team'),
                    'color': t.get('color', '#ef4444'),
                    'is_bot': bool(t.get('is_bot', False)),
                }
                for t in raw_teams
            ]
            meta_text = f"{len(participants)} فرق · {gs_data.get('map_id', 'meadow')}"

        streams.append({
            'room_id': r.id,
            'room_name': r.name,
            'game_type': r.game_type,
            'game_label_ar': game_label_ar,
            'game_label_en': game_label_en,
            'icon': icon,
            'host': r.created_by.username,
            'participants': participants,
            'meta_text': meta_text,
            'spectators_count': spec['count'],
            'spectators_names': spec['names'],
            'watch_url': watch_url,
        })
    return streams


@login_required
def live_streams_hub(request):
    """Streaming-style hub showing all live matches anyone can watch immediately."""
    return render(
        request,
        'games/live_hub.html',
        {
            'streams': _serialize_live_streams(),
            'current_lang': get_language() or 'ar',
            'theme': get_theme(request),
        },
    )


@login_required
def api_live_streams(request):
    """Real-time JSON feed of live playing matches for Home widget & Live Hub."""
    return JsonResponse({'ok': True, 'streams': _serialize_live_streams()})


@login_required
@require_http_methods(['POST'])
def worms_api_action(request, room_id):
    """HTTP fallback POST action for Worms (move, jump, fire, bot_step, rematch)."""
    room = get_object_or_404(GameRoom, id=room_id, game_type='worms')
    user_player = room.players.filter(user=request.user).first()
    if not user_player:
        return JsonResponse({'status': 'error', 'message': 'Not in this room'}, status=403)
    try:
        body = json.loads(request.body.decode('utf-8') or '{}')
    except (ValueError, UnicodeDecodeError):
        return JsonResponse({'status': 'error', 'message': 'Invalid JSON'}, status=400)

    action = body.get('type')
    with transaction.atomic():
        room = GameRoom.objects.select_for_update().get(id=room_id)
        gs = GameState.objects.select_for_update().get(room=room)
        data = gs.data

        if action == 'move':
            ok, err, fx = worms_engine.process_move(data, user_player.player_index, body.get('dir', 'right'))
            if not ok:
                return JsonResponse({'status': 'error', 'message': err}, status=400)
            gs.data = data
            gs.save(update_fields=['data', 'updated_at'])
            return JsonResponse({'status': 'ok', 'room_status': room.status, 'state': data, 'move_fx': fx})

        if action == 'jump':
            ok, err, fx = worms_engine.process_jump(data, user_player.player_index, body.get('kind', 'forward'))
            if not ok:
                return JsonResponse({'status': 'error', 'message': err}, status=400)
            gs.data = data
            gs.save(update_fields=['data', 'updated_at'])
            return JsonResponse({'status': 'ok', 'room_status': room.status, 'state': data, 'move_fx': fx})

        if action == 'fire':
            ok, err, anim = worms_engine.process_fire(
                data,
                user_player.player_index,
                int(body.get('action_seq', -1)),
                str(body.get('weapon', 'bazooka')),
                float(body.get('angle', 0.0)),
                float(body.get('power', 0.6)),
                target_x=float(body['target_x']) if body.get('target_x') is not None else None,
            )
            if not ok:
                return JsonResponse({'status': 'error', 'message': err}, status=400)
            gs.current_turn = data['turn_team']
            gs.data = data
            gs.save(update_fields=['current_turn', 'data', 'updated_at'])
            if data['status'] == 'finished' and room.status != 'finished':
                room.status = 'finished'
                room.save(update_fields=['status', 'updated_at'])
            return JsonResponse({'status': 'ok', 'room_status': room.status, 'anim': anim, 'state': data})

        if action == 'bot_step':
            anim = worms_engine.run_bot_turn(data)
            if anim:
                gs.current_turn = data['turn_team']
                gs.data = data
                gs.save(update_fields=['current_turn', 'data', 'updated_at'])
                if data['status'] == 'finished' and room.status != 'finished':
                    room.status = 'finished'
                    room.save(update_fields=['status', 'updated_at'])
            return JsonResponse({'status': 'ok', 'room_status': room.status, 'anim': anim, 'state': data})

    return JsonResponse({'status': 'error', 'message': 'Unknown action'}, status=400)


@login_required
def api_table_state(request, room_id):
    """Return masked online table game state for the requesting player."""
    from .table_engine import serialize_table_for_player

    table_games = ['domino', 'poker', 'chess', 'billiards', 'pingpong']
    room = get_object_or_404(GameRoom, id=room_id, game_type__in=table_games)
    gp = room.players.filter(user=request.user).first()
    viewer_idx = gp.player_index if gp else -1
    if not hasattr(room, 'game_state'):
        return JsonResponse({'status': 'waiting', 'room_status': room.status})
    state = serialize_table_for_player(room.game_type, room.game_state.data, viewer_idx)
    return JsonResponse({'status': 'ok', 'room_status': room.status, 'state': state})


@login_required
@require_POST
def api_table_action(request, room_id):
    """Apply an online table game action and broadcast updated state via Channels."""
    from .table_engine import apply_table_action, serialize_table_for_player

    table_games = ['domino', 'poker', 'chess', 'billiards', 'pingpong']
    room = get_object_or_404(GameRoom, id=room_id, game_type__in=table_games)
    gp = room.players.filter(user=request.user).first()
    if not gp:
        return JsonResponse({'status': 'error', 'message': 'Not in room'}, status=403)
    if room.status != 'playing' or not hasattr(room, 'game_state'):
        return JsonResponse({'status': 'error', 'message': 'Game not active'}, status=400)

    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except json.JSONDecodeError:
        payload = {}

    action_type = payload.get('action', '')
    with transaction.atomic():
        gs = GameState.objects.select_for_update().get(room=room)
        new_state, err = apply_table_action(room.game_type, gs.data, gp.player_index, action_type, payload)
        if err:
            return JsonResponse({'status': 'error', 'message': err}, status=400)
        gs.current_turn = new_state.get('current_turn', 0)
        gs.data = new_state
        gs.save(update_fields=['current_turn', 'data', 'updated_at'])

    try:
        channel_layer = get_channel_layer()
        if channel_layer is not None:
            async_to_sync(channel_layer.group_send)(
                f"table_{room.id}",
                {'type': 'table_update', 'state': new_state},
            )
    except Exception:
        pass

    masked = serialize_table_for_player(room.game_type, new_state, gp.player_index)
    return JsonResponse({'status': 'ok', 'state': masked})


@login_required
@require_POST
def api_invite_friend(request, room_id):
    """Send a 1-click game room invite notification to a friend."""
    from django.contrib.auth.models import User

    room = get_object_or_404(GameRoom, id=room_id)
    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except json.JSONDecodeError:
        payload = request.POST

    friend_id = payload.get('friend_id')
    friend = get_object_or_404(User, id=friend_id)
    target_url = reverse('worms_room', args=[room.id]) if room.game_type == 'worms' else reverse('game_room', args=[room.id])
    game_label = room.game_type.upper()

    create_notification(
        recipient=friend,
        actor=request.user,
        verb='game_invite',
        text=f"دعوة تحدي في {game_label} — غرفة: {room.name}",
        target_url=target_url,
    )
    return JsonResponse({'status': 'ok', 'invited': friend.username})


@login_required
@require_POST
def api_send_invite_chat(request, room_id):
    """Send the copied game room invite link directly into a private chat with a friend."""
    from django.contrib.auth.models import User
    from posts.models import ChatRoom, Message

    room = get_object_or_404(GameRoom, id=room_id)
    try:
        payload = json.loads(request.body.decode('utf-8') or '{}')
    except json.JSONDecodeError:
        payload = request.POST

    friend_id = payload.get('friend_id')
    friend = get_object_or_404(User, id=friend_id)
    target_path = reverse('worms_room', args=[room.id]) if room.game_type == 'worms' else reverse('game_room', args=[room.id])
    full_url = request.build_absolute_uri(target_path)

    u1, u2 = (request.user, friend) if request.user.id < friend.id else (friend, request.user)
    chat_room, _ = ChatRoom.objects.get_or_create(user1=u1, user2=u2)
    msg_text = f"🎮 تعال نلعب {room.game_type.upper()} معاً في غرفة ({room.name}):\n{full_url}"
    Message.objects.create(room=chat_room, sender=request.user, content=msg_text)

    create_notification(
        recipient=friend,
        actor=request.user,
        verb='game_invite',
        text=f"أرسل لك رابط غرفة {room.game_type.upper()} في المحادثة!",
        target_url=target_path,
    )
    return JsonResponse({'status': 'ok', 'sent_to': friend.username})


@login_required
@require_POST
def challenge_friend(request):
    """Create a room for any game and immediately invite a friend in 1 click."""
    from django.contrib.auth.models import User

    friend_id = request.POST.get('friend_id')
    game_type = request.POST.get('game_type', 'domino')
    if game_type not in ('ludo', 'domino', 'poker', 'chess', 'billiards', 'pingpong', 'worms'):
        game_type = 'domino'

    max_players = 5 if game_type == 'poker' else (4 if game_type in ('ludo', 'domino', 'worms') else 2)
    room = GameRoom.objects.create(
        name=f"{request.user.username} • {game_type.title()}",
        game_type=game_type,
        max_players=max_players,
        created_by=request.user,
        status='waiting',
    )
    GamePlayer.objects.create(room=room, user=request.user, player_index=0, is_ready=True)

    target_url = reverse('worms_room', args=[room.id]) if game_type == 'worms' else reverse('game_room', args=[room.id])
    if friend_id:
        friend = User.objects.filter(id=friend_id).first()
        if friend and friend.id != request.user.id:
            create_notification(
                recipient=friend,
                actor=request.user,
                verb='game_invite',
                text=f"تحدّاك في {game_type.upper()}! اضغط للانضمام",
                target_url=target_url,
            )

    return redirect(target_url)
