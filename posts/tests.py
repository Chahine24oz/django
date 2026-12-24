import json

from django.contrib.auth.models import User
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import Client, TestCase, TransactionTestCase
from django.urls import reverse

from games.models import GamePlayer, GameRoom
from .models import Book, ChatRoom, FriendRequest, Message, Notification, Post, Story, StoryReaction, StoryView, create_notification


class NotificationAndChatTests(TestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        self.alice = User.objects.create_user(username='alice', email='alice@example.com', password='password123')
        self.bob = User.objects.create_user(username='bob', email='bob@example.com', password='password123')
        self.client_a = Client()
        self.client_b = Client()
        self.client_a.login(username='alice', password='password123')
        self.client_b.login(username='bob', password='password123')

    def test_no_self_notification(self):
        notif = create_notification(self.alice, self.alice, 'like', text='self')
        self.assertIsNone(notif)
        self.assertEqual(Notification.objects.count(), 0)

    def test_post_like_comment_repost_create_notifications(self):
        post = Post.objects.create(title='Coffee Time', content='Best Algerian coffee!', author=self.alice)

        # Bob likes Alice's post
        self.client_b.post(reverse('like_post', args=[post.id]))
        self.assertTrue(Notification.objects.filter(recipient=self.alice, actor=self.bob, verb='like').exists())

        # Bob comments on Alice's post
        self.client_b.post(reverse('add_comment', args=[post.id]), {'content': 'Looks delicious!'})
        self.assertTrue(Notification.objects.filter(recipient=self.alice, actor=self.bob, verb='comment').exists())

        # Bob reposts Alice's post
        self.client_b.post(reverse('repost', args=[post.id]))
        self.assertTrue(Notification.objects.filter(recipient=self.alice, actor=self.bob, verb='repost').exists())

        # Notifications API returns unread count = 3
        api_resp = self.client_a.get(reverse('api_notifications'))
        self.assertEqual(api_resp.status_code, 200)
        data = api_resp.json()
        self.assertEqual(data['unread_count'], 3)
        self.assertEqual(len(data['notifications']), 3)

        # Notifications full page renders
        page_resp = self.client_a.get(reverse('notifications_page'))
        self.assertEqual(page_resp.status_code, 200)

        # Mark one read
        first_id = data['notifications'][0]['id']
        mark_resp = self.client_a.post(reverse('api_mark_notification_read', args=[first_id]))
        self.assertEqual(mark_resp.json()['unread_count'], 2)

        # Mark all read
        all_resp = self.client_a.post(reverse('api_mark_all_notifications_read'))
        self.assertEqual(all_resp.json()['unread_count'], 0)

    def test_friend_request_and_accept_notifications(self):
        # Bob sends friend request to Alice
        self.client_b.post(reverse('send_friend_request', args=['alice']))
        req = FriendRequest.objects.get(from_user=self.bob, to_user=self.alice)
        self.assertTrue(
            Notification.objects.filter(recipient=self.alice, actor=self.bob, verb='friend_request', is_read=False).exists()
        )

        # Alice accepts -> Bob notified, Alice's friend_request notification marked read
        self.client_a.post(reverse('accept_friend_request', args=[req.id]))
        self.assertTrue(
            Notification.objects.filter(recipient=self.bob, actor=self.alice, verb='friend_accept').exists()
        )
        self.assertFalse(
            Notification.objects.filter(recipient=self.alice, actor=self.bob, verb='friend_request', is_read=False).exists()
        )

    def test_start_chat_search_send_notify_and_read_receipts(self):
        # Chat inbox renders directly (no redirect)
        inbox = self.client_a.get(reverse('chat_page'))
        self.assertEqual(inbox.status_code, 200)

        # User search finds Bob for starting a new conversation
        search = self.client_a.get(reverse('api_chat_search_users') + '?q=bo')
        self.assertEqual(search.status_code, 200)
        usernames = [u['username'] for u in search.json()['users']]
        self.assertIn('bob', usernames)
        self.assertNotIn('alice', usernames)

        # Alice opens chat with Bob and sends two messages
        chat_resp = self.client_a.get(reverse('chat_view', args=['bob']))
        self.assertEqual(chat_resp.status_code, 200)

        m1 = self.client_a.post(
            reverse('send_message_by_user', args=['bob']),
            data=json.dumps({'content': 'Salam Bob!'}),
            content_type='application/json',
        )
        self.assertEqual(m1.status_code, 200)
        msg_id = m1.json()['message']['id']

        m2 = self.client_a.post(
            reverse('send_message_by_user', args=['bob']),
            data=json.dumps({'content': 'Ready for Ludo?'}),
            content_type='application/json',
        )
        self.assertEqual(m2.status_code, 200)

        # Bob has 2 unread messages and 1 deduplicated unread message notification
        bob_notif = self.client_b.get(reverse('api_notifications')).json()
        self.assertEqual(bob_notif['unread_messages_count'], 2)
        self.assertEqual(bob_notif['unread_count'], 1)
        self.assertEqual(bob_notif['notifications'][0]['text'], 'Ready for Ludo?')

        # Bob's sidebar conversations list shows Alice with unread_count = 2
        convs = self.client_b.get(reverse('api_chat_conversations')).json()['conversations']
        self.assertEqual(len(convs), 1)
        self.assertEqual(convs[0]['username'], 'alice')
        self.assertEqual(convs[0]['unread_count'], 2)

        # Bob opens chat with Alice -> messages & notification automatically marked read
        self.client_b.get(reverse('chat_view', args=['alice']))
        bob_notif_after = self.client_b.get(reverse('api_notifications')).json()
        self.assertEqual(bob_notif_after['unread_messages_count'], 0)
        self.assertEqual(bob_notif_after['unread_count'], 0)

        # Alice polls messages -> gets read receipt for msg_id
        alice_poll = self.client_a.get(reverse('get_messages_by_user', args=['bob']) + '?after_id=0').json()
        self.assertIn(msg_id, alice_poll['read_ids'])

    def test_game_join_notifies_room_host(self):
        room = GameRoom.objects.create(name='Ludo Night', created_by=self.alice, max_players=4, status='waiting')
        GamePlayer.objects.create(room=room, user=self.alice, player_index=0, is_ready=True)

        self.client_b.post(reverse('join_room', args=[room.id]))
        self.assertTrue(
            Notification.objects.filter(recipient=self.alice, actor=self.bob, verb='game_join').exists()
        )

    def test_online_offline_presence_and_last_seen_duration(self):
        from datetime import timedelta
        from django.utils import timezone
        from .models import Friendship, Profile

        Friendship.objects.create(user1=self.alice, user2=self.bob)

        # Bob makes a request -> middleware marks Bob online
        self.client_b.get(reverse('home'))
        self.bob.profile.refresh_from_db()
        self.assertTrue(self.bob.profile.is_online)

        search_online = self.client_a.get(reverse('api_chat_search_users') + '?q=bob').json()
        self.assertEqual(len(search_online['users']), 1)
        self.assertTrue(search_online['users'][0]['is_online'])

        # Simulate Bob offline for 15 minutes
        Profile.objects.filter(user=self.bob).update(last_seen=timezone.now() - timedelta(minutes=15))
        self.bob.profile.refresh_from_db()
        self.assertFalse(self.bob.profile.is_online)

        poll = self.client_a.get(reverse('get_messages_by_user', args=['bob'])).json()
        self.assertFalse(poll['other_presence']['is_online'])
        self.assertIn('15', poll['other_presence']['status_full'])

        # Conversations API returns friends list with presence & online count = 0
        convs = self.client_a.get(reverse('api_chat_conversations')).json()
        self.assertEqual(convs['online_friends_count'], 0)
        self.assertEqual(len(convs['friends']), 1)
        self.assertFalse(convs['friends'][0]['is_online'])
        self.assertIn('15', convs['friends'][0]['status_full'])

    def test_create_styled_post_with_background_and_studio_renders(self):
        studio = self.client_a.get(reverse('create_post'))
        self.assertEqual(studio.status_code, 200)
        self.assertContains(studio, 'photoEditorCanvas')

        style = {
            'background': 'sunset',
            'text_color': '#ffffff',
            'font_family': 'cairo',
            'font_size': 'xl',
            'text_align': 'center',
            'is_bold': True,
            'is_italic': False,
            'is_underline': False,
        }
        resp = self.client_a.post(
            reverse('create_post'),
            {
                'post_type': 'text',
                'title': 'مساء القهوة ☕',
                'content': 'أحلى مساء مع CoffeDZ 🔥',
                'style_data': json.dumps(style),
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(resp.status_code, 200)
        payload = resp.json()
        self.assertEqual(payload['status'], 'ok')

        post = Post.objects.get(id=payload['post_id'])
        self.assertTrue(post.has_styled_background)
        self.assertIn('linear-gradient', post.get_background_css())
        self.assertTrue(post.style_data['is_bold'])

        home_resp = self.client_a.get(reverse('home'))
        self.assertEqual(home_resp.status_code, 200)
        self.assertContains(home_resp, 'styled-post-banner')

        detail_resp = self.client_a.get(reverse('post_detail', args=[post.id]))
        self.assertEqual(detail_resp.status_code, 200)
        self.assertContains(detail_resp, 'styled-post-banner')

    def test_facebook_stories_full_flow(self):
        # 1. Create a Facebook-style Text Story via AJAX
        resp = self.client_a.post(
            reverse('create_story'),
            {
                'story_type': 'text',
                'text_content': 'قهوة الصباح ☕🔥',
                'background': 'aurora',
                'style_data': json.dumps({'font': 'bold', 'stickers': [{'emoji': '🔥', 'x': 50, 'y': 30}]}),
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data['status'], 'ok')
        story_id = data['story_id']

        story = Story.objects.get(id=story_id)
        self.assertEqual(story.story_type, 'text')
        self.assertEqual(story.background, 'aurora')

        # 2. Home renders Facebook Stories tray and viewer/creator modals
        home_resp = self.client_b.get(reverse('home'))
        self.assertEqual(home_resp.status_code, 200)
        self.assertContains(home_resp, 'fbStoriesTrack')
        self.assertContains(home_resp, 'fbStoryViewer')
        self.assertContains(home_resp, 'fbStoryCreator')

        # 3. Bob sees Alice's story as unseen initially
        api_resp = self.client_b.get(reverse('api_stories'))
        groups = api_resp.json()['groups']
        self.assertEqual(len(groups), 1)
        self.assertTrue(groups[0]['has_unseen'])

        # 4. Bob views the story -> recorded in StoryView
        view_resp = self.client_b.post(reverse('api_story_view', args=[story_id]))
        self.assertEqual(view_resp.status_code, 200)
        self.assertEqual(view_resp.json()['view_count'], 1)
        self.assertTrue(StoryView.objects.filter(story=story, viewer=self.bob).exists())

        # 5. Bob reacts with ❤️ -> saved & notifies Alice
        react_resp = self.client_b.post(
            reverse('api_story_react', args=[story_id]),
            data=json.dumps({'emoji': '❤️'}),
            content_type='application/json',
        )
        self.assertEqual(react_resp.status_code, 200)
        self.assertEqual(react_resp.json()['emoji'], '❤️')
        self.assertTrue(StoryReaction.objects.filter(story=story, user=self.bob, emoji='❤️').exists())
        self.assertTrue(Notification.objects.filter(recipient=self.alice, actor=self.bob, verb='story_reaction').exists())

        # 6. Bob replies to the story -> creates DM Message & notifies Alice
        reply_resp = self.client_b.post(
            reverse('api_story_reply', args=[story_id]),
            data=json.dumps({'text': 'أحلى قهوة!'}),
            content_type='application/json',
        )
        self.assertEqual(reply_resp.status_code, 200)
        self.assertTrue(Message.objects.filter(sender=self.bob, content__icontains='أحلى قهوة!').exists())
        self.assertTrue(Notification.objects.filter(recipient=self.alice, actor=self.bob, verb='story_reply').exists())

        # 7. Alice sees Bob in her viewers list with his reaction
        owner_groups = self.client_a.get(reverse('api_stories')).json()['groups']
        alice_story = owner_groups[0]['stories'][0]
        self.assertEqual(alice_story['view_count'], 1)
        self.assertEqual(alice_story['viewers'][0]['username'], 'bob')
        self.assertEqual(alice_story['viewers'][0]['reaction'], '❤️')

        # 8. Alice deletes the story via AJAX
        del_resp = self.client_a.post(
            reverse('delete_story', args=[story_id]),
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(del_resp.status_code, 200)
        self.assertFalse(Story.objects.filter(id=story_id).exists())

    def test_chat_file_upload_and_links(self):
        uploaded = SimpleUploadedFile('notes.pdf', b'%PDF-1.4 dummy content', content_type='application/pdf')
        resp = self.client_a.post(
            reverse('send_message_by_user', args=['bob']),
            {
                'content': 'شاهد هذا الرابط https://example.com/docs',
                'attachment': uploaded,
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(resp.status_code, 200)
        data = resp.json()
        self.assertEqual(data['status'], 'ok')
        msg = data['message']
        self.assertEqual(msg['attachment_type'], 'file')
        self.assertEqual(msg['attachment_name'], 'notes.pdf')
        self.assertTrue(msg['attachment_url'].endswith('.pdf'))

        # File-only message (without text) also works
        img_file = SimpleUploadedFile('pic.png', b'\x89PNG\r\n\x1a\n', content_type='image/png')
        resp2 = self.client_a.post(
            reverse('send_message_by_user', args=['bob']),
            {'attachment': img_file},
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(resp2.status_code, 200)
        self.assertEqual(resp2.json()['message']['attachment_type'], 'image')

        # Chat page renders attachment button, file card, and linkifier
        page = self.client_b.get(reverse('chat_view', args=['alice']))
        self.assertEqual(page.status_code, 200)
        self.assertContains(page, 'chatAttachBtn')
        self.assertContains(page, 'notes.pdf')
        self.assertContains(page, 'linkifyText')

    def test_ajax_engage_and_share_post_to_friend_in_chat(self):
        post = Post.objects.create(author=self.alice, title='منشور رائع', content='تفاصيل المنشور')

        # 1. AJAX Like
        like_resp = self.client_b.post(reverse('like_post', args=[post.id]), HTTP_X_REQUESTED_WITH='XMLHttpRequest')
        self.assertEqual(like_resp.status_code, 200)
        self.assertTrue(like_resp.json()['liked'])
        self.assertEqual(like_resp.json()['likes_count'], 1)

        # 2. AJAX Inline Comment + Fetch + Delete
        c_resp = self.client_b.post(
            reverse('add_comment', args=[post.id]),
            data=json.dumps({'content': 'أحسنت! 👏'}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(c_resp.status_code, 200)
        c_id = c_resp.json()['comment']['id']
        self.assertEqual(c_resp.json()['comments_count'], 1)

        list_resp = self.client_a.get(reverse('api_post_comments', args=[post.id]))
        self.assertEqual(len(list_resp.json()['comments']), 1)

        del_c = self.client_b.post(reverse('delete_comment', args=[c_id]), HTTP_X_REQUESTED_WITH='XMLHttpRequest')
        self.assertEqual(del_c.json()['comments_count'], 0)

        # 3. AJAX Repost
        rep_resp = self.client_b.post(reverse('repost', args=[post.id]), HTTP_X_REQUESTED_WITH='XMLHttpRequest')
        self.assertEqual(rep_resp.status_code, 200)
        self.assertTrue(rep_resp.json()['reposted'])
        self.assertEqual(rep_resp.json()['reposts_count'], 1)

        # 4. 1-Click Share Post to Friend in Chat
        share_resp = self.client_b.post(
            reverse('api_share_post_to_chat', args=[post.id]),
            data=json.dumps({'username': 'alice', 'note': 'شاهد هذا المنشور!'}),
            content_type='application/json',
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(share_resp.status_code, 200)
        self.assertEqual(share_resp.json()['status'], 'ok')
        self.assertTrue(
            Message.objects.filter(
                sender=self.bob,
                content__icontains=f'/post/{post.id}/',
            ).exists()
        )

    def test_library_upload_pdf_cover_read_and_delete(self):
        pdf = SimpleUploadedFile('algeria_history.pdf', b'%PDF-1.4 sample pdf content', content_type='application/pdf')
        # Minimal valid 1x1 PNG bytes for ImageField validation
        png_bytes = (
            b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01'
            b'\x08\x02\x00\x00\x00\x90wS\xde\x00\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00'
            b'\x00\x01\x01\x00\x05\x18\xd4n\x00\x00\x00\x00IEND\xaeB`\x82'
        )
        cover = SimpleUploadedFile('cover.png', png_bytes, content_type='image/png')

        resp = self.client_a.post(
            reverse('add_book'),
            {
                'title': 'تاريخ الجزائر',
                'author_name': 'مؤلف',
                'category': 'history',
                'is_public': '1',
                'pdf_file': pdf,
                'cover_image': cover,
            },
            HTTP_X_REQUESTED_WITH='XMLHttpRequest',
        )
        self.assertEqual(resp.status_code, 200)
        book_id = resp.json()['book_id']
        book = Book.objects.get(id=book_id)
        self.assertEqual(book.title, 'تاريخ الجزائر')
        self.assertTrue(bool(book.cover_image))

        # Library page shows book
        lib_resp = self.client_a.get(reverse('library_page'))
        self.assertEqual(lib_resp.status_code, 200)
        self.assertContains(lib_resp, 'تاريخ الجزائر')

        # Reader page renders 3D Flip-Book canvas & saves/restores reading progress
        read_resp = self.client_a.get(reverse('read_book', args=[book_id]))
        self.assertEqual(read_resp.status_code, 200)
        self.assertContains(read_resp, 'bookBinding')
        self.assertContains(read_resp, 'pageCanvasLeft')

        # Save reading progress to page 14 of 100 at 1.4x zoom
        prog_resp = self.client_a.post(
            reverse('api_save_book_progress', args=[book_id]),
            data=json.dumps({'current_page': 14, 'total_pages': 100, 'zoom': 1.4}),
            content_type='application/json',
        )
        self.assertEqual(prog_resp.status_code, 200)
        self.assertEqual(prog_resp.json()['current_page'], 14)
        self.assertEqual(prog_resp.json()['progress_pct'], 14)

        # Reopening reader restores saved page 14
        reopen = self.client_a.get(reverse('read_book', args=[book_id]))
        self.assertContains(reopen, '"savedPage": 14')

        pdf_resp = self.client_a.get(reverse('serve_book_pdf', args=[book_id]))
        self.assertEqual(pdf_resp.status_code, 200)
        self.assertEqual(pdf_resp['Content-Type'], 'application/pdf')
        self.assertIn('inline', pdf_resp['Content-Disposition'])
        self.assertEqual(pdf_resp.get('X-Frame-Options'), 'SAMEORIGIN')
        pdf_resp.close()

        # Delete book
        del_resp = self.client_a.post(reverse('delete_book', args=[book_id]), HTTP_X_REQUESTED_WITH='XMLHttpRequest')
        self.assertEqual(del_resp.status_code, 200)
        self.assertFalse(Book.objects.filter(id=book_id).exists())


class RealtimeWebSocketTests(TransactionTestCase):
    """Verify Notifications & Chat WebSocket consumers, auth guards, and live broadcasts."""

    def setUp(self):
        self.alice = User.objects.create_user(username='ws_alice', password='Password123!')
        self.bob = User.objects.create_user(username='ws_bob', password='Password123!')
        self.stranger = User.objects.create_user(username='ws_stranger', password='Password123!')
        self.room = ChatRoom.objects.create(user1=self.alice, user2=self.bob)

    def test_notifications_and_chat_websockets(self):
        import asyncio
        from channels.routing import URLRouter
        from channels.testing import WebsocketCommunicator
        from posts.routing import websocket_urlpatterns
        from posts.realtime import broadcast_chat_message, notify_user_realtime

        app = URLRouter(websocket_urlpatterns)

        async def run_ws():
            # 1. Notifications WebSocket receives live push
            c_notif = WebsocketCommunicator(app, '/ws/notifications/')
            c_notif.scope['user'] = self.bob
            ok, _ = await c_notif.connect()
            self.assertTrue(ok)
            hello = await c_notif.receive_json_from()
            self.assertEqual(hello['type'], 'connected')

            await asyncio.to_thread(notify_user_realtime, self.bob.id, {'id': 99, 'verb': 'like', 'text': 'New like'})
            pushed = await c_notif.receive_json_from()
            self.assertEqual(pushed['type'], 'notification')
            self.assertEqual(pushed['verb'], 'like')
            await c_notif.disconnect()

            # 2. Stranger rejected from private ChatRoom WebSocket
            c_stranger = WebsocketCommunicator(app, f'/ws/chat/{self.room.id}/')
            c_stranger.scope['user'] = self.stranger
            ok_stranger, _ = await c_stranger.connect()
            self.assertFalse(ok_stranger)

            # 3. Room participants connect and receive live chat broadcast
            c_alice = WebsocketCommunicator(app, f'/ws/chat/{self.room.id}/')
            c_alice.scope['user'] = self.alice
            c_bob = WebsocketCommunicator(app, f'/ws/chat/{self.room.id}/')
            c_bob.scope['user'] = self.bob
            self.assertTrue((await c_alice.connect())[0])
            self.assertTrue((await c_bob.connect())[0])
            await c_alice.receive_json_from()
            await c_bob.receive_json_from()

            await asyncio.to_thread(
                broadcast_chat_message,
                self.room.id,
                {'id': 1, 'sender_id': self.alice.id, 'content': 'Salam WS!'},
            )
            msg_a = await c_alice.receive_json_from()
            msg_b = await c_bob.receive_json_from()
            self.assertEqual(msg_a['type'], 'message')
            self.assertTrue(msg_a['message']['is_me'])
            self.assertFalse(msg_b['message']['is_me'])
            self.assertEqual(msg_b['message']['content'], 'Salam WS!')

            await c_alice.disconnect()
            await c_bob.disconnect()

            # 4. Video call WebRTC signaling via ChatConsumer + incoming_call via NotificationsConsumer
            c_bob_notif = WebsocketCommunicator(app, '/ws/notifications/')
            c_bob_notif.scope['user'] = self.bob
            self.assertTrue((await c_bob_notif.connect())[0])
            await c_bob_notif.receive_json_from()

            c_alice2 = WebsocketCommunicator(app, f'/ws/chat/{self.room.id}/')
            c_alice2.scope['user'] = self.alice
            c_bob2 = WebsocketCommunicator(app, f'/ws/chat/{self.room.id}/')
            c_bob2.scope['user'] = self.bob
            self.assertTrue((await c_alice2.connect())[0])
            self.assertTrue((await c_bob2.connect())[0])
            await c_alice2.receive_json_from()
            await c_bob2.receive_json_from()

            await c_alice2.send_json_to({'type': 'video_call_invite', 'call_type': 'video'})
            sig_bob = await c_bob2.receive_json_from()
            self.assertEqual(sig_bob['type'], 'signal')
            self.assertEqual(sig_bob['signal_type'], 'video_call_invite')
            self.assertEqual(sig_bob['call_type'], 'video')

            notif_call = await c_bob_notif.receive_json_from()
            self.assertEqual(notif_call['type'], 'incoming_call')
            self.assertEqual(notif_call['caller_username'], self.alice.username)

            await c_bob2.send_json_to({'type': 'video_call_accept', 'call_type': 'video'})
            sig_alice = await c_alice2.receive_json_from()
            self.assertEqual(sig_alice['signal_type'], 'video_call_accept')

            await c_alice2.disconnect()
            await c_bob2.disconnect()
            await c_bob_notif.disconnect()

        asyncio.run(run_ws())
