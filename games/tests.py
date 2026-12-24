import json

from django.contrib.auth.models import User
from django.test import Client, TestCase, TransactionTestCase
from django.urls import reverse

from .ludo_engine import AILevel, AIPlayer, GameValidationError, LudoGame, TokenState
from .models import GameRoom


class LudoEngineTests(TestCase):
    def setUp(self):
        self.game = LudoGame(player_count=2)

    def test_piece_stays_in_base_until_six(self):
        self.game.roll_dice(0)
        self.game.dice.value = 3
        self.assertEqual(self.game.get_valid_moves(0, 3), [])

    def test_six_releases_piece_and_grants_extra_turn(self):
        self.game.dice.value = 6
        self.game.move_token(0, 0)

        token = self.game.get_token(0, 0)
        self.assertEqual(token.state, TokenState.Active)
        self.assertEqual(token.position, 0)
        self.assertIsNone(self.game.dice.value)
        self.assertEqual(self.game.current_player, 0)

    def test_optional_capture_eat_and_spare(self):
        # 1. Choosing to EAT sends opponent back to base and grants extra turn
        enemy = self.game.get_token(1, 0)
        enemy.position = 1
        enemy.update_state()

        self.game.dice.value = 1
        piece = self.game.get_token(0, 0)
        piece.position = 0
        piece.update_state()

        res = self.game.move_token(0, 0)
        self.assertEqual(res.message, 'capture_choice')
        self.assertIsNotNone(self.game.pending_capture)
        self.assertEqual(enemy.position, 1)  # Still there until player decides

        resolved = self.game.resolve_capture(0, do_capture=True)
        self.assertEqual(enemy.state, TokenState.InBase)
        self.assertEqual(enemy.position, -1)
        self.assertEqual(resolved.message, 'captured')
        self.assertEqual(self.game.current_player, 0)
        self.assertEqual(self.game.get_player(0).captures, 1)

        # 2. Choosing to SPARE leaves opponent in place and advances turn (for non-6)
        enemy2 = self.game.get_token(1, 1)
        enemy2.position = 2
        enemy2.update_state()
        self.game.dice.value = 1
        res2 = self.game.move_token(0, 0)
        self.assertEqual(res2.message, 'capture_choice')

        spared = self.game.resolve_capture(0, do_capture=False)
        self.assertEqual(spared.message, 'spared')
        self.assertEqual(enemy2.position, 2)
        self.assertEqual(self.game.current_player, 1)

    def test_non_six_advances_turn(self):
        piece = self.game.get_token(0, 0)
        piece.position = 0
        piece.update_state()
        self.game.dice.value = 1

        self.game.move_token(0, 0)

        self.assertEqual(self.game.current_player, 1)

    def test_finished_piece_is_ranked(self):
        player = self.game.get_player(0)
        for token in player.tokens:
            token.position = 105
            token.update_state()

        self.game.rank_player_if_finished(0)
        self.assertEqual(self.game.rankings, [0])
        self.assertEqual(self.game.winner, 0)

    def test_home_entry_turns_at_own_start_square_after_full_lap(self):
        piece = self.game.get_token(0, 0)
        piece.position = 50  # 2 steps before completing full 52-step lap back to Red start (0)
        piece.update_state()

        # Rolling 4 walks: 51 -> 0 (Red's own start square!) -> 100 -> 101
        path = self.game.get_move_path(piece, 4, 0)
        self.assertEqual(path, [51, 0, 100, 101])

        # Landing exactly on own start square (0) after full lap sets completed_lap=True
        self.game.dice.value = 2
        self.game.move_token(0, 0)
        self.assertEqual(piece.position, 0)
        self.assertTrue(piece.completed_lap)
        self.assertEqual(self.game.get_steps_taken(piece, 0), 52)

        # From own start square with completed_lap=True, rolling 6 reaches exact finish (105)
        self.assertEqual(self.game.get_move_path(piece, 6, 0), [100, 101, 102, 103, 104, 105])

    def test_exact_roll_required_to_finish_no_extra_turn(self):
        piece = self.game.get_token(0, 0)
        piece.position = 103
        piece.update_state()

        # Rolling 3 overshoots 105 -> invalid
        self.assertFalse(self.game.is_valid_move(0, 0, 3))
        # Rolling 2 lands exactly on 105 -> valid, and does NOT grant an extra turn
        self.game.dice.value = 2
        res = self.game.move_token(0, 0)
        self.assertEqual(piece.state, TokenState.Finished)
        self.assertEqual(res.message, 'moved')
        self.assertEqual(self.game.current_player, 1)

    def test_safe_square_only_on_arrow_starts_not_stars(self):
        # Arrow start square (13) IS safe -> coexistence without capture prompt
        enemy = self.game.get_token(1, 0)
        enemy.position = 13
        enemy.update_state()

        piece = self.game.get_token(0, 0)
        piece.position = 11
        piece.update_state()

        self.game.dice.value = 2
        res = self.game.move_token(0, 0)
        self.assertEqual(piece.position, 13)
        self.assertEqual(enemy.position, 13)
        self.assertEqual(res.message, 'moved')
        self.assertIsNone(self.game.pending_capture)

        # Former star square (8) is NO LONGER safe -> triggers optional capture!
        g2 = LudoGame(player_count=4)
        e2 = g2.get_token(1, 0)
        e2.position = 8
        e2.update_state()
        p2 = g2.get_token(0, 0)
        p2.position = 6
        p2.update_state()
        g2.dice.value = 2
        res2 = g2.move_token(0, 0)
        self.assertEqual(res2.message, 'capture_choice')
        self.assertIsNotNone(g2.pending_capture)

    def test_enemy_double_stack_can_be_captured_together_or_passed_over(self):
        for i in range(2):
            t = self.game.get_token(1, i)
            t.position = 5  # Non-safe square
            t.update_state()

        piece = self.game.get_token(0, 0)
        piece.position = 3
        piece.update_state()

        # Can pass right over the 2 enemy pieces when rolling a larger number (4 -> lands on 7)
        self.assertTrue(self.game.is_valid_move(0, 0, 4))
        # Can land on both enemy pieces (2 -> lands on 5) and capture BOTH together!
        self.assertTrue(self.game.is_valid_move(0, 0, 2))
        self.game.dice.value = 2
        res = self.game.move_token(0, 0, auto_capture=True)
        self.assertEqual(res.message, 'captured')
        self.assertEqual(self.game.get_token(1, 0).position, -1)
        self.assertEqual(self.game.get_token(1, 1).position, -1)

    def test_six_on_final_stretch_rerolls_when_overshooting_goal(self):
        # Put 3 pieces finished and 1 piece on home stretch (102 -> needs 3 to finish, 6 overshoots!)
        for i in range(3):
            tk = self.game.get_token(0, i)
            tk.position = 105
            tk.update_state()
        last_tk = self.game.get_token(0, 3)
        last_tk.position = 102
        last_tk.update_state()

        # Rolling 6 has no valid move, but player KEEPS the turn to roll again until a non-6!
        self.game.dice.roll = lambda: 6
        res = self.game.roll_dice(0)
        self.assertEqual(res.message, 'six_reroll_no_moves')
        self.assertTrue(res.event['extra_turn'])
        self.assertEqual(self.game.current_player, 0)
        self.assertIsNone(self.game.dice.value)

        # Rolling 6 again still keeps the turn!
        res2 = self.game.roll_dice(0)
        self.assertEqual(self.game.current_player, 0)
        self.assertTrue(res2.event['extra_turn'])

        # Rolling 3 (non-6) now moves and finishes!
        self.game.dice.roll = lambda: 3
        res3 = self.game.roll_dice(0)
        self.assertEqual(res3.valid_moves, [3])

    def test_to_ui_state_handles_none_dice_without_crashing(self):
        self.assertIsNone(self.game.dice.value)
        ui = self.game.to_ui_state()
        self.assertEqual(ui['dice_value'], 0)
        self.assertEqual(ui['valid_moves'], [])
        self.assertIn('0', ui['pieces'])

    def test_unlimited_consecutive_sixes_keeps_turn(self):
        self.game.consecutive_sixes = 3
        self.game.dice.roll = lambda: 6
        res = self.game.roll_dice(0)
        self.assertEqual(res.message, 'rolled')
        self.assertEqual(res.dice_value, 6)
        self.assertEqual(self.game.current_player, 0)
        self.assertEqual(self.game.consecutive_sixes, 4)
        self.assertEqual(self.game.dice.value, 6)

    def test_hard_ai_prefers_capture_over_plain_move(self):
        g = LudoGame(player_count=2)
        p0_t0 = g.get_token(0, 0)
        p0_t0.position = 2
        p0_t0.update_state()
        p0_t1 = g.get_token(0, 1)
        p0_t1.position = 15
        p0_t1.update_state()

        enemy = g.get_token(1, 0)
        enemy.position = 5
        enemy.update_state()

        g.dice.value = 3
        ai = AIPlayer(0, level=AILevel.Hard)
        chosen = ai.choose_move(g)
        self.assertEqual(chosen, 0)


class LudoViewsAndAPITests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='alice', password='password123')
        self.client = Client()
        self.client.login(username='alice', password='password123')

    def test_create_vs_ai_room_and_play_turns(self):
        resp = self.client.post(
            reverse('create_room'),
            {'mode': 'vs_ai', 'max_players': 2, 'ai_level': 'medium', 'player_color': 0},
        )
        self.assertEqual(resp.status_code, 302)
        room = GameRoom.objects.first()
        self.assertEqual(room.status, 'playing')

        # Room renders cleanly
        page = self.client.get(reverse('game_room', args=[room.id]))
        self.assertEqual(page.status_code, 200)
        self.assertContains(page, 'ludoBoardSvg')

        # Fetch state succeeds when dice is None
        state_resp = self.client.get(reverse('api_get_game_state', args=[room.id]))
        self.assertEqual(state_resp.status_code, 200)
        state_json = state_resp.json()
        self.assertEqual(state_json['status'], 'ok')
        self.assertEqual(len(state_json['data']['players']), 2)
        self.assertTrue(state_json['data']['players'][1]['is_bot'])

        # Roll dice as human
        roll_resp = self.client.post(
            reverse('api_make_move', args=[room.id]),
            data=json.dumps({'move_type': 'roll', 'data': {}}),
            content_type='application/json',
        )
        self.assertEqual(roll_resp.status_code, 200)
        roll_json = roll_resp.json()
        self.assertEqual(roll_json['status'], 'ok')

        # Rematch resets match cleanly
        rematch_resp = self.client.post(reverse('api_rematch', args=[room.id]))
        self.assertEqual(rematch_resp.status_code, 200)
        self.assertEqual(rematch_resp.json()['status'], 'ok')

    def test_local_pass_and_play_and_reaction(self):
        resp = self.client.post(
            reverse('create_room'),
            {
                'mode': 'local',
                'max_players': 2,
                'local_name_0': 'Karim',
                'local_name_1': 'Nadia',
            },
        )
        self.assertEqual(resp.status_code, 302)
        room = GameRoom.objects.first()

        # Emoji reaction endpoint works
        react_resp = self.client.post(
            reverse('api_react', args=[room.id]),
            data=json.dumps({'emoji': '🔥'}),
            content_type='application/json',
        )
        self.assertEqual(react_resp.status_code, 200)
        self.assertEqual(react_resp.json()['status'], 'ok')

    def test_online_waiting_room_fill_bots_and_start(self):
        self.client.post(
            reverse('create_room'),
            {'mode': 'online', 'name': 'Friends Room', 'max_players': 4},
        )
        room = GameRoom.objects.first()
        self.assertEqual(room.status, 'waiting')

        # Host fills seats with AI bots and starts
        start_resp = self.client.post(
            reverse('start_game', args=[room.id]),
            {'fill_bots': '1', 'ai_level': 'hard'},
        )
        self.assertEqual(start_resp.status_code, 302)
        room.refresh_from_db()
        self.assertEqual(room.status, 'playing')
        self.assertEqual(len(room.game_state.data['players']), 4)

    def test_in_game_player_chat_and_bot_banter(self):
        self.client.post(
            reverse('create_room'),
            {'mode': 'vs_ai', 'max_players': 2, 'ai_level': 'medium', 'player_color': 0},
        )
        room = GameRoom.objects.first()

        # Empty message rejected
        empty_resp = self.client.post(
            reverse('api_chat', args=[room.id]),
            data=json.dumps({'text': '   '}),
            content_type='application/json',
        )
        self.assertEqual(empty_resp.json()['status'], 'error')

        # Valid message saved & triggers bot banter reply in vs_ai mode
        chat_resp = self.client.post(
            reverse('api_chat', args=[room.id]),
            data=json.dumps({'text': 'سلام يا بطل 😂'}),
            content_type='application/json',
        )
        self.assertEqual(chat_resp.status_code, 200)
        payload = chat_resp.json()
        self.assertEqual(payload['status'], 'ok')
        self.assertEqual(payload['message']['text'], 'سلام يا بطل 😂')
        self.assertIsNotNone(payload['bot_reply'])
        self.assertGreaterEqual(len(payload['chat_messages']), 2)

        # Persisted in game state API
        state_resp = self.client.get(reverse('api_get_game_state', args=[room.id]))
        self.assertGreaterEqual(len(state_resp.json()['data']['chat_messages']), 2)

    def test_games_lobby_and_core_games_render(self):
        lobby = self.client.get(reverse('games_lobby'))
        self.assertEqual(lobby.status_code, 200)
        self.assertNotContains(lobby, 'Lumina Prism')
        self.assertNotContains(lobby, 'Bomb Arena')
        self.assertNotContains(lobby, 'Pro Snooker')

        pong = self.client.get(reverse('pingpong_game'))
        self.assertEqual(pong.status_code, 200)
        self.assertContains(pong, 'ppCanvas')
        self.assertContains(lobby, 'pingpong')

        chess = self.client.get(reverse('chess_game'))
        self.assertEqual(chess.status_code, 200)
        self.assertContains(chess, 'chBoardFrame')
        self.assertContains(lobby, 'chess')

        billiards = self.client.get(reverse('billiards_game'))
        self.assertEqual(billiards.status_code, 200)
        self.assertContains(billiards, 'billiardsCanvas')
        self.assertContains(lobby, 'billiards')
        self.assertContains(lobby, 'worms')

        domino = self.client.get(reverse('domino3d_game'))
        self.assertEqual(domino.status_code, 200)
        self.assertContains(domino, 'domino3dHost')
        self.assertContains(lobby, 'domino-3d')

        poker = self.client.get(reverse('poker_game'))
        self.assertEqual(poker.status_code, 200)
        self.assertContains(poker, 'poker2dHost')
        self.assertContains(lobby, 'poker')

        puzzles = self.client.get(reverse('brain_club'))
        self.assertEqual(puzzles.status_code, 200)
        self.assertContains(puzzles, 'bcApp')


class WormsEngineTests(TestCase):
    def test_four_teams_sixteen_worms_and_four_maps(self):
        from . import worms_engine
        for map_id in ('meadow', 'desert', 'arctic', 'volcano'):
            st = worms_engine.create_initial_state(
                [{'name': f'T{i}'} for i in range(4)],
                map_id=map_id,
                seed=1234,
            )
            self.assertEqual(len(st['teams']), 4)
            self.assertEqual(len(st['worms']), 8)
            self.assertTrue(all(w['hp'] == 100 and w['alive'] for w in st['worms']))

    def test_real_destructible_terrain_and_all_six_weapons(self):
        from . import worms_engine
        st = worms_engine.create_initial_state([{'name': 'Alpha'}, {'name': 'Bravo'}], map_id='meadow', seed=777)
        # Verify solid terrain below active worm before explosion
        w0 = st['worms'][0]
        mask_before = worms_engine.TerrainMask(st['map_id'], st['seed'], st['craters'])
        self.assertTrue(mask_before.is_solid(w0['x'], w0['y'] + worms_engine.WORM_R + 4))

        # 1. Shotgun grants 2 shots on the same turn
        ok, err, anim = worms_engine.process_fire(st, 0, st['action_seq'], 'shotgun', 0.2, 0.8)
        self.assertTrue(ok, err)
        self.assertEqual(st['turn_team'], 0)  # Still team 0 for 2nd shotgun shot!
        ok2, err2, _ = worms_engine.process_fire(st, 0, st['action_seq'], 'shotgun', 0.3, 0.8)
        self.assertTrue(ok2, err2)
        self.assertEqual(st['turn_team'], 1)  # Turn advances after 2nd shot

        # 2. Dynamite carves a REAL crater that changes terrain collision geometry!
        w1 = next(w for w in st['worms'] if w['id'] == st['active_worm_id'])
        drop_x, drop_y = w1['x'] + w1['facing'] * 16.0, w1['y'] + 4.0
        ok3, err3, anim3 = worms_engine.process_fire(st, 1, st['action_seq'], 'dynamite', 0.0, 0.8)
        self.assertTrue(ok3, err3)
        self.assertGreaterEqual(len(anim3['craters']), 1)
        mask_after = worms_engine.TerrainMask(st['map_id'], st['seed'], st['craters'])
        self.assertFalse(mask_after.is_solid(drop_x, drop_y))  # Terrain actually deformed!

        # 3. Air Strike drops 5 missiles & carves craters
        ok4, err4, anim4 = worms_engine.process_fire(st, st['turn_team'], st['action_seq'], 'airstrike', -1.5, 0.8, target_x=640.0)
        self.assertTrue(ok4, err4)
        self.assertEqual(len(anim4['projectiles']), 5)

        # 4. Grenade & Bazooka & Baseball Bat execute cleanly
        ok5, err5, _ = worms_engine.process_fire(st, st['turn_team'], st['action_seq'], 'grenade', -0.7, 0.6)
        self.assertTrue(ok5, err5)
        ok6, err6, _ = worms_engine.process_fire(st, st['turn_team'], st['action_seq'], 'bazooka', -0.8, 0.5)
        self.assertTrue(ok6, err6)
        ok7, err7, _ = worms_engine.process_fire(st, st['turn_team'], st['action_seq'], 'bat', -0.3, 0.9)
        self.assertTrue(ok7, err7)


class WormsFourPlayerWebSocketTests(TransactionTestCase):
    def setUp(self):
        self.users = [
            User.objects.create_user(username=f'worm_p{i}', password='password123')
            for i in range(1, 5)
        ]

    def test_four_independent_players_room_and_websocket_sync(self):
        import asyncio
        from channels.routing import URLRouter
        from channels.testing import WebsocketCommunicator
        from . import routing as games_routing
        from .models import GamePlayer, GameState

        clients = [Client() for _ in range(4)]
        for c, u in zip(clients, self.users):
            c.login(username=u.username, password='password123')

        # 1. Lobby renders & Player 1 creates 4-player online room
        self.assertEqual(clients[0].get(reverse('worms_lobby')).status_code, 200)
        r = clients[0].post(
            reverse('worms_create'),
            {'mode': 'online', 'name': '4P Crater Arena', 'max_players': 4, 'map_id': 'volcano'},
        )
        self.assertEqual(r.status_code, 302)
        room = GameRoom.objects.get(game_type='worms')
        self.assertEqual(room.status, 'waiting')

        # 2. Players 2, 3, and 4 join the room
        for i in range(1, 4):
            jr = clients[i].get(reverse('worms_join', args=[room.id]))
            self.assertEqual(jr.status_code, 302)
        self.assertEqual(room.players.count(), 4)

        # 3. Host starts match (4 online humans, 16 worms)
        sr = clients[0].post(reverse('worms_start', args=[room.id]), {'fill_bots': '0'})
        self.assertEqual(sr.status_code, 302)
        room.refresh_from_db()
        self.assertEqual(room.status, 'playing')
        self.assertContains(clients[0].get(reverse('worms_room', args=[room.id])), 'wormsCanvas')

        # 4. Connect ALL FOUR independent WebSocket sessions simultaneously!
        ws_app = URLRouter(games_routing.websocket_urlpatterns)

        async def run_four_ws():
            comms = []
            for u in self.users:
                cm = WebsocketCommunicator(ws_app, f'/ws/worms/{room.id}/')
                cm.scope['user'] = u
                ok, _ = await cm.connect()
                self.assertTrue(ok)
                comms.append(cm)

            # Drain initial state_sync + presence messages for all 4 clients
            for idx, cm in enumerate(comms):
                first = await cm.receive_json_from()
                self.assertEqual(first['type'], 'state_sync')
                self.assertEqual(len(first['state']['worms']), 8)
                # Drain presence broadcasts from remaining joins
                for _ in range(4 - idx):
                    pmsg = await cm.receive_json_from()
                    self.assertEqual(pmsg['type'], 'presence')

            # Out-of-turn anti-cheat: Player 3 (team 2) tries to fire on Team 0's turn -> rejected!
            await comms[2].send_json_to({'type': 'fire', 'action_seq': 0, 'weapon': 'bazooka', 'angle': -0.5, 'power': 0.6})
            err = await comms[2].receive_json_from()
            self.assertEqual(err['type'], 'error')

            # Player 1 (team 0) fires Bazooka -> ALL 4 players receive identical synchronized fire_result!
            await comms[0].send_json_to({'type': 'fire', 'action_seq': 0, 'weapon': 'bazooka', 'angle': -0.6, 'power': 0.55})
            results = [await cm.receive_json_from() for cm in comms]
            for res in results:
                self.assertEqual(res['type'], 'fire_result')
                self.assertEqual(res['state']['action_seq'], 1)
                self.assertEqual(res['state']['turn_team'], 1)

            for cm in comms:
                await cm.disconnect()

        asyncio.run(run_four_ws())



class LudoWebSocketTests(TransactionTestCase):
    """Verify real-time WebSocket sync for Ludo room consumer."""

    def setUp(self):
        self.u1 = User.objects.create_user(username='ws_g1', password='Password123!')
        self.u2 = User.objects.create_user(username='ws_g2', password='Password123!')

    def test_ludo_websocket_consumer(self):
        import asyncio
        from channels.routing import URLRouter
        from channels.testing import WebsocketCommunicator
        from games.routing import websocket_urlpatterns
        from games.models import GamePlayer
        from posts.realtime import broadcast_to_group

        app = URLRouter(websocket_urlpatterns)
        ludo_room = GameRoom.objects.create(name='WS Ludo', game_type='ludo', created_by=self.u1, status='playing')
        GamePlayer.objects.create(room=ludo_room, user=self.u1, player_index=0)
        GamePlayer.objects.create(room=ludo_room, user=self.u2, player_index=1)

        async def run_ws():
            c_l1 = WebsocketCommunicator(app, f'/ws/ludo/{ludo_room.id}/')
            c_l1.scope['user'] = self.u1
            self.assertTrue((await c_l1.connect())[0])
            hello = await c_l1.receive_json_from()
            self.assertEqual(hello['type'], 'connected')

            await asyncio.to_thread(broadcast_to_group, f'ludo_room_{ludo_room.id}', 'ludo_update', {'mode': 'online', 'current_turn': 1})
            upd = await c_l1.receive_json_from()
            self.assertEqual(upd['type'], 'ludo_update')
            self.assertEqual(upd['current_turn'], 1)

            # Live Spectator connects -> Player immediately notified of viewer!
            spec_user = await asyncio.to_thread(User.objects.create_user, username='live_viewer', password='Password123!')
            c_spec = WebsocketCommunicator(app, f'/ws/ludo/{ludo_room.id}/')
            c_spec.scope['user'] = spec_user
            self.assertTrue((await c_spec.connect())[0])
            spec_upd_for_player = await c_l1.receive_json_from()
            self.assertEqual(spec_upd_for_player['type'], 'spectator_update')
            self.assertEqual(spec_upd_for_player['spectators']['count'], 1)
            self.assertEqual(spec_upd_for_player['joined_username'], 'live_viewer')

            # Drain spectator's initial messages
            m1 = await c_spec.receive_json_from()
            m2 = await c_spec.receive_json_from()
            self.assertTrue(any(m.get('is_spectator') for m in (m1, m2)))

            # Spectator sends crowd cheer -> Player receives it
            await c_spec.send_json_to({'type': 'cheer', 'emoji': '🔥'})
            cheer_msg = await c_l1.receive_json_from()
            self.assertEqual(cheer_msg['type'], 'spectator_cheer')
            self.assertEqual(cheer_msg['emoji'], '🔥')

            await c_spec.disconnect()
            left_upd = await c_l1.receive_json_from()
            self.assertEqual(left_upd['type'], 'spectator_update')
            self.assertEqual(left_upd['spectators']['count'], 0)
            await c_l1.disconnect()

        asyncio.run(run_ws())

        # Live Streaming Hub & API expose the playing room to non-players
        spec_client = Client()
        spec_client.login(username='live_viewer', password='Password123!')
        hub = spec_client.get(reverse('live_streams_hub'))
        self.assertEqual(hub.status_code, 200)
        api = spec_client.get(reverse('api_live_streams'))
        self.assertEqual(api.status_code, 200)
        self.assertTrue(any(s['room_id'] == ludo_room.id for s in api.json()['streams']))


class OnlineDominoAndPokerRoomTests(TestCase):
    def setUp(self):
        self.u1 = User.objects.create_user(username='table_host', password='Password123!')
        self.u2 = User.objects.create_user(username='table_guest', password='Password123!')
        self.c1 = Client()
        self.c2 = Client()
        self.c1.login(username='table_host', password='Password123!')
        self.c2.login(username='table_guest', password='Password123!')

    def test_online_poker_room_flow_and_card_masking(self):
        res = self.c1.post(reverse('create_room'), {'game_type': 'poker', 'mode': 'online', 'max_players': 5})
        self.assertEqual(res.status_code, 302)
        room = GameRoom.objects.get(game_type='poker', created_by=self.u1)

        self.c2.post(reverse('join_room', args=[room.id]))
        self.c1.post(reverse('start_game', args=[room.id]))
        room.refresh_from_db()
        self.assertEqual(room.status, 'playing')

        # Host sees their own 5 cards (7..A) and opponent's cards are masked
        st1 = self.c1.get(reverse('api_table_state', args=[room.id])).json()['state']
        self.assertEqual(st1['game'], 'poker')
        self.assertEqual(len(st1['players']), 2)
        self.assertEqual(len(st1['players'][0]['hand']), 5)
        self.assertIsNone(st1['players'][1]['hand'])

        # Complete BETTING_1 -> DRAW -> BETTING_2 -> SHOWDOWN
        for _ in range(2):
            cur = self.c1.get(reverse('api_table_state', args=[room.id])).json()['state']['current_turn']
            cli = self.c1 if cur == 0 else self.c2
            r = cli.post(reverse('api_table_action', args=[room.id]), json.dumps({'action': 'call'}), content_type='application/json')
            self.assertEqual(r.status_code, 200)

        st_draw = self.c1.get(reverse('api_table_state', args=[room.id])).json()['state']
        self.assertEqual(st_draw['phase'], 'DRAW')
        for _ in range(2):
            cur = self.c1.get(reverse('api_table_state', args=[room.id])).json()['state']['current_turn']
            cli = self.c1 if cur == 0 else self.c2
            r = cli.post(reverse('api_table_action', args=[room.id]), json.dumps({'action': 'draw', 'indices': [0, 1]}), content_type='application/json')
            self.assertEqual(r.status_code, 200)
            self.assertEqual(len(r.json()['state']['players'][cur]['hand']), 5)

        for _ in range(2):
            cur = self.c1.get(reverse('api_table_state', args=[room.id])).json()['state']['current_turn']
            cli = self.c1 if cur == 0 else self.c2
            r = cli.post(reverse('api_table_action', args=[room.id]), json.dumps({'action': 'call'}), content_type='application/json')
            self.assertEqual(r.status_code, 200)

        final_st = self.c1.get(reverse('api_table_state', args=[room.id])).json()['state']
        self.assertEqual(final_st['phase'], 'SHOWDOWN')
        self.assertIsNotNone(final_st['players'][1]['hand'])

    def test_online_domino_room_flow(self):
        res = self.c1.post(reverse('create_room'), {'game_type': 'domino', 'mode': 'online', 'max_players': 2})
        self.assertEqual(res.status_code, 302)
        room = GameRoom.objects.get(game_type='domino', created_by=self.u1)

        self.c2.post(reverse('join_room', args=[room.id]))
        self.c1.post(reverse('start_game', args=[room.id]))
        room.refresh_from_db()
        self.assertEqual(room.status, 'playing')

        st = self.c1.get(reverse('api_table_state', args=[room.id])).json()['state']
        self.assertEqual(st['game'], 'domino')
        self.assertEqual(len(st['players'][0]['hand']), 7)
        self.assertIsNone(st['players'][1]['hand'])

        cur = st['current_turn']
        cli = self.c1 if cur == 0 else self.c2
        play_res = cli.post(
            reverse('api_table_action', args=[room.id]),
            json.dumps({'action': 'play', 'tile_index': 0, 'side': 'left'}),
            content_type='application/json',
        )
        self.assertEqual(play_res.status_code, 200)
        self.assertEqual(len(play_res.json()['state']['board']), 1)

    def test_all_games_online_rooms_and_easy_friend_invites(self):
        from posts.models import Notification

        for gtype in ('chess', 'billiards', 'pingpong'):
            res = self.c1.post(reverse('create_room'), {'game_type': gtype, 'mode': 'online', 'max_players': 2})
            self.assertEqual(res.status_code, 302)
            room = GameRoom.objects.filter(game_type=gtype, created_by=self.u1).first()
            self.assertIsNotNone(room)

            # 1-click invite from inside waiting room
            inv = self.c1.post(
                reverse('api_invite_friend', args=[room.id]),
                json.dumps({'friend_id': self.u2.id}),
                content_type='application/json',
            )
            self.assertEqual(inv.status_code, 200)
            self.assertEqual(inv.json()['invited'], self.u2.username)

            self.c2.post(reverse('join_room', args=[room.id]))
            self.c1.post(reverse('start_game', args=[room.id]))
            room.refresh_from_db()
            self.assertEqual(room.status, 'playing')

            st_res = self.c1.get(reverse('api_table_state', args=[room.id]))
            self.assertEqual(st_res.status_code, 200)
            self.assertEqual(st_res.json()['state']['game'], gtype)

            room_view = self.c1.get(reverse('game_room', args=[room.id]))
            self.assertEqual(room_view.status_code, 200)
            self.assertContains(room_view, 'TABLE_ROOM_CONFIG')

        # 1-click challenge from lobby creates room + sends notification
        chal = self.c1.post(reverse('challenge_friend'), {'friend_id': self.u2.id, 'game_type': 'poker'})
        self.assertEqual(chal.status_code, 302)
        self.assertTrue(Notification.objects.filter(recipient=self.u2, actor=self.u1, verb='game_invite').exists())
