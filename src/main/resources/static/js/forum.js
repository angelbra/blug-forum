'use strict';
const statusBox = document.getElementById('status');
const base = new URL('.', document.querySelector('script[src$="/js/forum.js"]').src).pathname.replace(/js\/$/, '');
const url = path => base + path.replace(/^\//, '');
const notify = message => { statusBox.textContent = message; };
async function api(path, method = 'GET', data) {
    const headers = {};
    if (method !== 'GET') {
        const csrfResponse = await fetch(url('/api/auth/csrf'));
        if (!csrfResponse.ok) throw new Error('Unable to load security token. Please reload the page.');
        const csrf = await csrfResponse.json();
        headers[csrf.headerName] = csrf.token;
    }
    if (data) headers['Content-Type'] = data instanceof URLSearchParams ? 'application/x-www-form-urlencoded' : 'application/json';
    const response = await fetch(url(path), {method, headers, body: data ? (data instanceof URLSearchParams ? data : JSON.stringify(data)) : undefined});
    if (!response.ok) {
        const messages = {400: 'Check your entries. Passwords need 8–72 characters and at most 72 UTF-8 bytes.', 401: 'Sign in failed or your session expired. Please sign in again.', 403: 'This action is not permitted for your account, or your security token expired. Please reload and try again.', 404: 'This discussion or resource is unavailable to your account.', 409: 'That username or email is already in use, or the action conflicts with the current state.'};
        throw new Error(messages[response.status] || 'Unable to complete the request. Please try again.');
    }
    return response.status === 204 || !response.headers.get('content-type')?.includes('application/json') ? null : response.json();
}
function bind(id, action) {
    const form = document.getElementById(id);
    if (!form) return;
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const button = form.querySelector('button');
        button.disabled = true;
        try { notify(''); await action(Object.fromEntries(new FormData(form)), form); }
        catch (error) { notify(error.message); }
        finally { button.disabled = false; }
    });
}
function element(tag, text, parent) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (parent) parent.append(node);
    return node;
}
bind('login-form', async data => {
    await api('/api/auth/login', 'POST', new URLSearchParams(data));
    window.location.assign(url('/dashboard'));
});
bind('register-form', async (data, form) => {
    await api('/api/auth/register', 'POST', {username: data.username, email: data.email, password: data.password});
    document.getElementById('username').value = data.username;
    form.reset();
    notify('Account created. Sign in with your new username and password.');
    document.getElementById('password').focus();
});
bind('logout-form', async () => { await api('/api/auth/logout', 'POST'); window.location.assign(url('/login')); });
bind('forum-form', async (data, form) => { await api('/api/forums', 'POST', data); form.reset(); await loadForums(); notify('Forum created.'); });
let activeThread;
async function openThread(id) {
    document.getElementById('discussion').hidden = true;
    activeThread = null;
    const [thread, replies] = await Promise.all([api('/api/threads/' + id), api('/api/threads/' + id + '/posts')]);
    activeThread = id;
    document.getElementById('thread-title').textContent = thread.title + ' · #' + id;
    document.getElementById('thread-content').textContent = thread.content;
    const container = document.getElementById('replies');
    container.replaceChildren();
    for (const reply of replies) {
        const card = element('article', '', container); card.className = 'post-card';
        element('p', reply.content, card);
        element('small', 'Reply #' + reply.id + ' · User #' + reply.authorId, card);
    }
    if (!replies.length) element('p', 'No replies yet. Start the conversation.', container);
    document.getElementById('discussion').hidden = false;
}
bind('reply-form', async (data, form) => {
    if (!activeThread) throw new Error('Choose a discussion first.');
    await api('/api/threads/' + activeThread + '/posts', 'POST', data);
    form.reset(); await openThread(activeThread); notify('Reply posted.');
});
async function loadForums() {
    const forums = await api('/api/forums');
    const container = document.getElementById('forums');
    container.replaceChildren();
    if (!forums.length) element('p', 'No forums yet. Create the first one above.', container);
    for (const forum of forums) {
        const card = element('article', '', container); card.className = 'post-card';
        element('h3', forum.name + ' · #' + forum.id, card);
        element('p', forum.description, card);
        const list = element('div', '', card);
        const threads = await api('/api/forums/' + forum.id + '/threads');
        if (!threads.length) element('p', 'No discussions yet.', list);
        for (const thread of threads) {
            const button = element('button', thread.title + ' · #' + thread.id + (thread.isPublic ? '' : ' (private)'), list);
            button.type = 'button';
            button.addEventListener('click', () => { notify(''); openThread(thread.id).catch(error => notify(error.message)); });
        }
        const form = element('form', '', card);
        const titleLabel = element('label', 'New discussion title', form);
        const title = element('input', '', form); title.type = 'text'; title.name = 'title'; title.required = true; title.maxLength = 200; title.id = 'title-' + forum.id; titleLabel.htmlFor = title.id;
        const bodyLabel = element('label', 'Discussion', form);
        const body = element('textarea', '', form); body.name = 'content'; body.required = true; body.maxLength = 20000; body.id = 'body-' + forum.id; bodyLabel.htmlFor = body.id;
        const submit = element('button', 'Start discussion', form); submit.className = 'btn-primary';
        form.id = 'thread-form-' + forum.id;
        bind(form.id, async data => {
            const thread = await api('/api/forums/' + forum.id + '/threads', 'POST', {...data, isPublic: true});
            await loadForums(); await openThread(thread.id); notify('Discussion created.');
        });
    }
}
bind('admin-form', async data => {
    await api('/api/admin/' + data.resource + '/' + data.id + '/' + data.action, 'POST');
    activeThread = null; document.getElementById('discussion').hidden = true;
    await loadForums(); notify('Administration action completed.');
});
if (document.getElementById('forums')) loadForums().catch(error => notify(error.message));
