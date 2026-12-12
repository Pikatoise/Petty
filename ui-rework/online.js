"use strict";

(() => {
    const {demo, t, h, label, attrs, control, icon, field, input, option, actions, pixelIcon,
        sprite, defaultPet, guestPet, render, onAction, locale} = catalog;
    const {addScreen, arrow, initialFocus} = pocketFlow;
    const returnFromAccount = ui => ui.source?.join("/").replace(/\/default$/, "") || ui.route("scene");
    const normal = ["Обычное", "Default"];
    const empty = ["Пусто", "Empty"];
    const loading = ["Загрузка", "Loading"];
    const error = ["Ошибка", "Error"];
    const bodyExample = ["Привет! Сегодня у окна было солнечно, и Мисо весь день грелся на подоконнике.",
        "Hi! It was sunny by the window today, and Miso spent the afternoon on the sill."];
    const responseExample = ["Привет! Спасибо за письмо. Передавай Мисо привет от Китти.",
        "Hi! Thanks for the letter. Say hello to Miso for Kitty."];
    const shortResponse = ["Спасибо за приглашение! Скоро заглянем.", "Thanks for the invitation! We’ll visit soon."];
    const inviteExample = ["Заглядывай в гости. У нас новое любимое место для сна!",
        "Come visit sometime. We have a new favorite napping spot!"];
    const sentLetters = new Map();
    const dateTime = (hour = 18, minute = 24) => new Intl.DateTimeFormat(locale.value, {
        dateStyle: "short", timeStyle: "short", timeZone: "UTC"
    }).format(new Date(Date.UTC(2026, 11, 5, hour, minute)));

    const loadingOverlay = () => `<div class="online-loading" role="status" aria-label="${label(loading)}">
        <img src="icons/refresh.svg" width="48" height="48" alt="">
    </div>`;

    const isSuccess = key => ["OnlineRegistered", "OnlineDone", "OnlineLetterSent"].includes(key);
    function onlineSpeaker(key, errorId) {
        const success = isSuccess(key);
        const message = key ? label(key) : "";
        return petCreator.speakerNotice(`
            <div class="creator-notice-row">
                <span class="creator-notice-icon" aria-hidden="true"></span>
                <p role="alert"${attrs({id: errorId})}>${success ? "" : message}</p>
            </div>
            <div class="creator-notice-row">
                <span class="pocket-notice-success" aria-hidden="true">${pixelIcon("check")}</span>
                <p role="status">${success ? message : ""}</p>
            </div>`);
    }

    function onlineFrame(ui, title, content, {close, busy, message, width = 540}) {
        return ui.frame(title, `<div class="online-body">
            <div class="online-controls"${attrs({inert: busy})}>${content}</div>
            ${busy ? loadingOverlay() : ""}
        </div>`, {width, close, className: "online-window creator-notice-host", titleAccessory: onlineSpeaker(message)});
    }

    function bindSpeaker(root) {
        const host = root.querySelector(".online-modal") ?? root.querySelector(".online-window");
        const notice = host.querySelector(".creator-notice");
        const error = notice.querySelector('[role="alert"]');
        const success = notice.querySelector('[role="status"]');
        petCreator.observeNotice(notice);
        let trigger;
        function show(key) {
            const done = isSuccess(key);
            const message = key ? t(key) : "";
            if (message && !notice.contains(document.activeElement)) trigger = document.activeElement;
            error.textContent = done ? "" : message;
            success.textContent = done ? message : "";
        }
        function dismiss() {
            if (notice.contains(document.activeElement)) {
                const target = host.contains(trigger) ? trigger : host.querySelector(".pocket-close");
                target?.focus({preventScroll: true});
            }
            show(null);
        }
        notice.addEventListener("click", dismiss);
        host.addEventListener("keydown", event => {
            if (event.key === "Escape" && (error.textContent || success.textContent)) {
                event.preventDefault();
                dismiss();
            }
        });
        return show;
    }

    const authMessages = {
        invalid: "OnlineInvalidCredentials", "registration-invalid": "OnlineRegistrationInvalid", taken: "OnlineLoginTaken",
        registered: "OnlineRegistered", expired: "OnlineSessionEnded",
        "logout-offline": "OnlineLogoutUnconfirmed", error: "OnlineRequestFailed"
    };
    let authLogin = "";
    function passwordField(id, caption, hint) {
        const password = input({id, name: id, type: "password", maxlength: 128, autocomplete: "off", title: t(hint)});
        if (id === "confirm") return field(caption, password);
        const show = ["Показать пароль", "Show password"];
        return `<div class="field">
            <label for="${id}">${label(caption)}</label>
            <div class="auth-password">
                ${password}
                <button type="button" aria-controls="${id}" aria-label="${label(show)}" aria-pressed="false">
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                        <path fill-rule="evenodd" d="M7 5h10v2h3v2h2v2h2v2h-2v2h-2v2h-3v2H7v-2H4v-2H2v-2H0v-2h2V9h2V7h3z
                            M8 7v2H5v2H3v2h2v2h3v2h8v-2h3v-2h2v-2h-2V9h-3V7z"/>
                        <path d="M9 9h6v6H9z"/>
                        <path class="eye-slash" d="M2 2h2v2h2v2h2v2h2v2h2v2h2v2h2v2h2v2h2v2h2v2h-4v-2h-2v-2h-2v-2h-2v-2h-2v-2H8v-2H6V8H4V6H2z"/>
                    </svg>
                </button>
            </div>
        </div>`;
    }

    addScreen("account", "online", "OnlineAccount", {
        login: "OnlineSignInPage", registration: "OnlineRegistrationPage",
        invalid: ["Неверные данные", "Invalid credentials"], "registration-invalid": ["Ошибка регистрации", "Invalid registration"],
        taken: ["Логин занят", "Login taken"], registered: ["Аккаунт создан", "Registered"],
        expired: ["Сессия истекла", "Session ended"], loading, "registration-loading": ["Загрузка регистрации", "Registering"],
        error, "logout-offline": ["Выход без сети", "Offline sign-out"]
    }, (state, _, __, ui) => {
        const registering = ["registration", "registration-invalid", "registration-loading", "taken"].includes(state);
        const busy = state === "loading" || state === "registration-loading";
        const titleAccessory = onlineSpeaker(authMessages[state], "pocket-auth-error");
        return ui.frame("OnlineAccount", `
            <section class="auth-view">
                <div class="stack auth-controls"${busy ? " inert" : ""}>
                    ${authTabs(ui, registering)}
                    <form class="stack pocket-display" autocomplete="off">
                        ${field("OnlineLogin", input({name: "login", maxlength: 32, value: authLogin,
                            title: t("OnlineLoginHint"), autocapitalize: "none", spellcheck: "false"}))}
                        ${passwordField("password", "OnlinePassword", "OnlinePasswordHint")}
                        ${registering ? passwordField("confirm", "OnlineConfirmPassword", "OnlineConfirmPasswordHint") : ""}
                        ${control(registering ? "OnlineRegister" : "OnlineSignIn", {type: "submit", className: "primary"})}
                    </form>
                </div>
                ${loadingOverlay()}
            </section>`, {width: 420, close: returnFromAccount(ui), className: "pocket-account creator-notice-host",
                titleAccessory});
    }, (state, root, ui) => {
        if (["expired", "logout-offline"].includes(state)) demo.signedIn = false;
        const form = root.querySelector("form");
        const controls = root.querySelector(".auth-controls");
        const {login, password, confirm} = form.elements;
        for (const toggle of form.querySelectorAll(".auth-password button")) {
            const field = form.elements.namedItem(toggle.getAttribute("aria-controls"));
            toggle.addEventListener("click", () => {
                const reveal = field.type === "password";
                field.type = reveal ? "text" : "password";
                toggle.setAttribute("aria-pressed", String(reveal));
            });
        }
        const output = root.querySelector("#pocket-auth-error");
        const notice = output.closest(".creator-notice");
        const info = notice.querySelector('[role="status"]');
        petCreator.observeNotice(notice);
        function dismissNotice() {
            const field = form.querySelector('[aria-invalid="true"]');
            if (notice.contains(document.activeElement)) {
                (field ?? login).focus({preventScroll: true});
            }
            field?.removeAttribute("aria-invalid");
            field?.removeAttribute("aria-describedby");
            output.textContent = "";
            info.textContent = "";
        }
        notice.addEventListener("click", dismissNotice);
        root.querySelector(".pocket-account").addEventListener("keydown", event => {
            if (event.key === "Escape") dismissNotice();
        });
        login.addEventListener("input", () => { authLogin = login.value; });
        function authError(key, field) {
            info.textContent = "";
            output.textContent = t(key);
            field.setAttribute("aria-invalid", "true");
            field.setAttribute("aria-describedby", output.id);
            field.focus();
        }
        form.addEventListener("input", dismissNotice);
        form.addEventListener("submit", event => {
            event.preventDefault();
            if (controls.inert) return;
            const validLogin = /^[a-z\d_]{3,32}$/i.test(login.value.trim());
            const validPassword = password.value.length >= 12;
            if (confirm) {
                if (!validLogin || !validPassword || password.value !== confirm.value) {
                    authError("OnlineRegistrationInvalid", !validLogin ? login : !validPassword ? password : confirm);
                    return;
                }
            } else if (!validLogin || !validPassword) {
                authError("OnlineInvalidCredentials", validLogin ? password : login);
                return;
            }
            dismissNotice();
            controls.inert = true;
            // Simulate the request in the offline preview.
            setTimeout(() => {
                if (!controls.isConnected) return;
                controls.inert = false;
                if (confirm) {
                    if (login.value.trim().toLowerCase() === "miso") authError("OnlineLoginTaken", login);
                    else ui.go("account/registered");
                    return;
                }
                demo.account = login.value.trim();
                demo.signedIn = true;
                ui.go("friends");
            }, 700);
        });
    }, {preserveSource: true});

    function authTabs(ui, registering) {
        return `<nav class="pocket-tabs pocket-auth-tabs" aria-label="${label("OnlineAccount")}">
            ${control("OnlineSignInPage", {href: ui.route("account"), className: registering ? "subtle" : "primary",
                "aria-current": registering ? null : "page"})}
            ${control("OnlineRegistrationPage", {href: ui.route("account/registration"), className: registering ? "primary" : "subtle",
                "aria-current": registering ? "page" : null})}
        </nav>`;
    }

    const sections = [
        ["friends", "OnlineFriends", [["OnlineConversation", "history"], ["OnlineBlock", "block"], ["OnlineRemove", "remove"]]],
        ["incoming", "OnlineIncomingRequests", [["OnlineAccept", "accept"], ["OnlineDecline", "decline"]]],
        ["outgoing", "OnlineOutgoingRequests", [["OnlineCancelRequest", "cancel"]]],
        ["blocked", "OnlineBlockedUsers", [["OnlineUnblock", "unblock"]]]
    ];
    const expanded = new Set(["friends"]);
    const friendStates = {
        default: normal, empty, loading, error, add: "OnlineAddFriend", remove: "OnlineRemove", block: "OnlineBlock",
        "unknown-user": ["Пользователь недоступен", "User unavailable"], duplicate: ["Повторный запрос", "Duplicate request"]
    };
    let dashboardScroll = 0;
    let originAction;
    let friendUpdated = false;
    const contactIcons = {
        block: "M6 2h12v2h2v2h2v12h-2v2h-2v2H6v-2H4v-2H2V6h2V4h2zm1 3v1H6v1H5v10h1v1h1v1h10v-1h1v-1h1V7h-1V6h-1V5zM7 11h10v2H7z",
        remove: "M9 2h6v2h6v2H3V4h6zM5 8h14v12h-2v2H7v-2H5zm2 2v10h10V10zm2 2h2v6H9zm4 0h2v6h-2z"
    };
    function friendRow(person, items, type) {
        const buttons = items.map(([text, action]) => {
            const options = {action, "data-person": person, "data-type": type, className: "subtle"};
            if (contactIcons[action]) {
                const glyph = `<svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                    <path fill-rule="evenodd" d="${contactIcons[action]}"/></svg>`;
                return icon(glyph, text, {...options, "aria-label": `${t(text)} · ${person}`});
            }
            return control(action === "history" ? ["История", "History"] : text,
                {...options, "aria-label": `${t(text)} · ${person}`});
        });
        return `<div class="social-row">
            <div class="profile">${sprite(defaultPet, 42)}
                <div><strong>${h(person)}</strong><small class="muted">${label("Breed-british-shorthair")}</small></div>
            </div>
            ${actions(...buttons)}
        </div>`;
    }

    addScreen("friends", "online", "OnlineAccountAndFriends", friendStates, (state, _, __, ui) => {
        const adding = ["add", "unknown-user", "duplicate"].includes(state);
        const modal = adding || state === "remove" || state === "block";
        const contents = sections.map(([id, title, buttons]) => {
            const people = state === "empty" ? [] : demo.people[id];
            const open = expanded.has(id) || state === "empty";
            return `<details class="social-group" data-section="${id}"${attrs({open})}>
                <summary><span>${label(title)}</span><span class="social-count">${people.length}</span>${pixelIcon("arrow-right")}</summary>
                <div>${people.length ? people.map(person => friendRow(person, buttons, id)).join("")
                    : `<p class="muted">${label("OnlineEmpty")}</p>`}</div>
            </details>`;
        }).join("");
        const modalTitle = adding ? "OnlineAddFriend" : state === "block" ? "OnlineBlock" : "OnlineRemove";
        const errorKey = {duplicate: "OnlineFriendExists", "unknown-user": "OnlineUserUnavailable"}[state];
        return onlineFrame(ui, "OnlineAccountAndFriends", `<div class="pocket-social">
            <section class="stack"${attrs({inert: modal})}>
                <div class="online-person">${sprite(demo.pet.image, 48)}<h3>${h(demo.account)}</h3>
                    ${control("OnlineLogout", {action: "logout", className: "subtle"})}</div>
                <div class="pocket-display pocket-scroll stack-tight" id="social-scroll" tabindex="0"
                    aria-label="${label("OnlineAccountAndFriends")}">${contents}</div>
                ${control("OnlineAddFriend", {href: ui.route("friends/add"), id: "add-friend", className: "primary"})}
            </section>
            ${modal ? `<dialog class="petty pocket-window pocket-dialog pocket-flow online-modal creator-notice-host"
                    role="dialog" aria-modal="true" aria-labelledby="modal-heading" style="--window-width:460px">
                <div class="stack">
                    <header class="pocket-heading"><h2 id="modal-heading">${label(modalTitle)}</h2>
                        ${onlineSpeaker(errorKey)}${pocketFlow.close(ui.route("friends"))}</header>
                    <form class="stack">
                        ${adding ? `<div class="pocket-display">${field("OnlineExactLogin", input({name: "login", maxlength: 32, "data-initial-focus": true,
                            autocomplete: "off", autocapitalize: "none", spellcheck: "false"}))}</div>`
                            : `<p class="pocket-display pocket-body">${label(state === "block" ? "OnlineConfirmBlock" : "OnlineConfirmRemove", demo.contact)}</p>`}
                        ${actions(control("OnlineCancel", {href: ui.route("friends"), "data-initial-focus": !adding}),
                            control(adding ? "OnlineAdd" : state === "remove" ? ["Удалить", "Remove"] : modalTitle,
                                {type: "submit", className: adding ? "primary" : "danger"}))}
                    </form>
                </div>
            </dialog>` : ""}
        </div>`, {close: returnFromAccount(ui), busy: state === "loading", message: state === "error" ? "OnlineRequestFailed" : null});
    }, (state, root, ui) => {
        const show = bindSpeaker(root);
        if (friendUpdated) {
            show("OnlineDone");
            friendUpdated = false;
        }
        const scroll = root.querySelector("#social-scroll");
        const restore = ["pocket-friends", "pocket-history"].includes(ui.previous?.id);
        if (scroll) {
            if (restore) scroll.scrollTop = dashboardScroll;
            scroll.addEventListener("scroll", () => { if (scroll.isConnected) dashboardScroll = scroll.scrollTop; });
        }
        for (const section of root.querySelectorAll("details")) {
            if (state !== "empty") {
                section.addEventListener("toggle", () => {
                    if (section.open) expanded.add(section.dataset.section);
                    else expanded.delete(section.dataset.section);
                });
            }
        }
        const choose = (target, route) => {
            demo.contact = target.dataset.person;
            originAction = target.dataset.action;
            dashboardScroll = scroll.scrollTop;
            ui.go(route);
        };
        const removeFrom = (type, person) => {
            demo.people[type] = demo.people[type].filter(login => login !== person);
        };
        const removeRow = target => {
            removeFrom(target.dataset.type, target.dataset.person);
            friendUpdated = true;
            render();
            root.querySelector(`[data-section="${target.dataset.type}"] summary`)?.focus();
        };
        onAction(root, {
            history: target => choose(target, "history"),
            remove: target => choose(target, "friends/remove"),
            block: target => choose(target, "friends/block"),
            accept: target => {
                demo.people.friends.push(target.dataset.person);
                removeRow(target);
            },
            decline: removeRow, cancel: removeRow, unblock: removeRow,
            logout: () => { demo.signedIn = false; authLogin = ""; ui.go("account"); }
        });
        const modal = root.querySelector("[role=dialog]");
        if (!modal) {
            if (restore) {
                const adding = ["add", "unknown-user", "duplicate"].includes(ui.previous.state);
                const rowAction = [...root.querySelectorAll("[data-person]")].find(target =>
                    target.dataset.person === demo.contact && target.dataset.action === originAction);
                const target = adding ? root.querySelector("#add-friend")
                    : rowAction ?? root.querySelector('[data-section="friends"] summary');
                target?.setAttribute("data-initial-focus", "");
            }
            return;
        }
        modal.addEventListener("cancel", event => { event.preventDefault(); ui.go("friends"); });
        modal.showModal();
        modal.querySelector("form").addEventListener("input", () => show(null));
        modal.querySelector("[data-initial-focus]").focus({preventScroll: true});
        modal.querySelector("form").addEventListener("submit", event => {
            event.preventDefault();
            const name = event.target.elements.login?.value.trim().toLowerCase();
            if (name !== undefined) {
                if (!/^[a-z\d_]{3,32}$/.test(name) || name === demo.account.toLowerCase()) {
                    show("OnlineUserUnavailable");
                    return;
                }
                if (Object.values(demo.people).some(people => people.includes(name))) {
                    show("OnlineFriendExists");
                    return;
                }
                demo.people.outgoing.push(name);
                expanded.add("outgoing");
            } else {
                removeFrom("friends", demo.contact);
                if (state === "block") demo.people.blocked.push(demo.contact);
            }
            friendUpdated = true;
            ui.go("friends");
        });
    }, {preserveSource: true});

    function bubble(body, time, outgoing, read) {
        return `<article class="panel stack-tight message${outgoing ? " outbound" : ""}">
            <header><strong>${outgoing ? label(["Вы", "You"]) : h(demo.contact)}</strong><time>${h(time)}</time></header>
            <p>${h(body)}</p>
            ${outgoing ? `<small>${read ? label("OnlineReadAtFormat", dateTime(18, 25)) : label("OnlineUnread")}</small>` : ""}
        </article>`;
    }
    const bubbles = (messages, older = false) => messages.map((message, index) =>
        bubble(t(message), dateTime(older ? 16 : 18, 12 + index * 6), index % 2 === 1, older || index < messages.length - 1)).join("");
    const deliveredBubbles = person => (sentLetters.get(person) ?? []).map(body =>
        bubble(body, dateTime(18, 42), true, false)).join("");

    addScreen("history", "online", "OnlineConversation", {default: normal, empty, loading, error,
        older: ["Ранние письма", "Older letters"], removed: ["Переписка недоступна", "Conversation unavailable"]},
    (state, _, __, ui) => onlineFrame(ui, "OnlineConversation", `<div class="stack history-view">
        <div class="online-person">${arrow("left", "OnlineBack", {href: ui.route("friends"), className: "subtle"})}
            ${sprite(defaultPet, 48)}<h3>${h(demo.contact)}</h3>
            ${state === "error" ? control("OnlineRetry", {href: ui.route("history")}) : ""}
            ${state === "default" ? control(["Ранние письма", "Load older"], {action: "load-older"}) : ""}
        </div>
        <section class="history-list pocket-display pocket-body" id="history-list" tabindex="0" aria-label="${label("OnlineConversation")}"
            ${attrs(state === "older" ? initialFocus : {})}>
            ${["empty", "removed"].includes(state) ? `<p class="muted">${label("OnlineEmpty")}</p>` : ""}
            ${state === "older" ? bubbles([inviteExample, demo.contact !== "miso" ? shortResponse : responseExample],
                true) : ""}
            ${["default", "older", "error"].includes(state)
                ? bubbles(demo.contact !== "miso" ? [inviteExample, shortResponse] :
                    [bodyExample, responseExample, inviteExample, responseExample])
                    + deliveredBubbles(demo.contact) : ""}
        </section>
    </div>`, {close: ui.route("friends"), busy: state === "loading",
        message: {error: "OnlineRequestFailed", removed: "OnlineFriendRequired"}[state]}), (state, root, ui) => {
        bindSpeaker(root);
        const list = root.querySelector("#history-list");
        root.querySelector(".pocket-flow").addEventListener("keydown", event => {
            if (event.key === "Escape" && !event.defaultPrevented) ui.go("friends");
        });
        if (state === "older" && keepHistoryPosition && ui.previous?.state === "default") {
            list.scrollTop = list.children[2].offsetTop - list.children[0].offsetTop;
            keepHistoryPosition = false;
        }
        if (state === "default") {
            list.scrollTop = list.scrollHeight;
            onAction(root, {"load-older": () => ui.go("history/older")});
            list.addEventListener("scroll", () => {
                if (list.isConnected && list.scrollTop === 0 && list.scrollHeight > list.clientHeight) {
                    keepHistoryPosition = true;
                    ui.go("history/older");
                }
            }, {passive: true});
        }
    }, {preserveSource: true});
    let keepHistoryPosition = false;

    const composeStates = {default: ["Черновик", "Draft"], loading, limit: ["Лимит 10/10", "Quota 10/10"],
        "no-friends": "OnlineNoFriends", invalid: ["Ошибка текста", "Invalid letter"], retry: ["Отправка не подтверждена", "Send uncertain"],
        sent: ["Отправлено", "Sent"], error, removed: ["Получатель недоступен", "Recipient unavailable"]};
    const quotas = new Map();
    const quotaFor = person => quotas.get(person) ?? 4;
    const draft = {recipient: "miso", body: ""};
    let pending = null;
    let confirmed = null;
    const example = () => ({recipient: "miso", body: t(bodyExample)});
    const validBody = body => Boolean(body.trim()) && [...body].length <= 500 && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/.test(body);
    addScreen("compose", "letters", "OnlineCompose", composeStates, (state, _, __, ui) => {
        const sent = state === "sent";
        const retry = state === "retry";
        const busy = state === "loading";
        const frozen = sent || retry;
        const people = ["no-friends", "removed"].includes(state) ? [] : demo.people.friends;
        const active = sent ? confirmed ?? example() : retry ? pending ?? confirmed ?? example() : draft;
        const recipient = frozen || people.includes(active.recipient) ? active.recipient : people[0];
        const available = Boolean(recipient);
        const quota = state === "limit" ? 10 : quotaFor(recipient);
        const limited = quota >= 10;
        const composeStatus = {"no-friends": "OnlineNoFriends", invalid: "OnlineLetterInvalid",
            limit: "OnlineQuotaReached", sent: "OnlineLetterSent", retry: "OnlineSendRetry",
            error: "OnlineRequestFailed", removed: "OnlineFriendRequired"}[state] ??
            (limited ? "OnlineQuotaReached" : !available ? "OnlineNoFriends" : "");
        return onlineFrame(ui, "OnlineCompose", `<form class="stack compose-view">
            <div class="stack pocket-display">
                <div class="stack-tight">
                    <label for="letter-recipient">${label("OnlineRecipient")}</label>
                    <div class="pocket-recipient">
                        <select id="letter-recipient" name="recipient"${attrs({disabled: frozen || !available})}>${available
                            ? (frozen ? [recipient] : people).map(person => option(person, person, person === recipient)).join("") : option("", "—", true)}</select>
                        ${icon('<img src="icons/refresh.svg" width="22" height="22" alt="">', "OnlineRefresh", {action: "refresh", disabled: frozen})}
                    </div>
                    ${available ? `<p class="letter-quota">${label("OnlineQuotaFormat", quota, 10)}</p>` : ""}
                </div>
                <div class="stack-tight">
                    <div class="letter-heading"><label for="letter-body">${label("OnlineLetterBody")}</label>
                        <span id="letter-count">${[...active.body].length}/500</span></div>
                    <textarea id="letter-body" name="body" aria-describedby="letter-count letter-notice"${attrs({readonly: frozen})}>${h(active.body)}</textarea>
                    <p class="muted" id="letter-notice">${label("OnlineLetterNotice")}</p>
                </div>
            </div>
            ${control(retry ? "OnlineRetry" : "OnlineSend", {type: "submit", className: "primary",
                disabled: !retry && (!validBody(active.body) || sent || busy || limited || !available)})}
        </form>`, {close: ui.route("scene/hover"), busy, message: busy ? null : composeStatus});
    }, (state, root, ui) => {
        const show = bindSpeaker(root);
        const form = root.querySelector("form");
        const {recipient, body} = form.elements;
        const submit = form.querySelector("[type=submit]");
        const limited = () => state === "limit" || quotaFor(recipient.value) >= 10;
        recipient.addEventListener("change", () => {
            draft.recipient = recipient.value;
            render({focusId: recipient.id});
        });
        body.addEventListener("input", () => {
            draft.body = body.value;
            const count = root.querySelector("#letter-count");
            const length = [...body.value].length;
            count.textContent = `${length}/500`;
            count.classList.toggle("over-limit", length > 500);
            submit.disabled = !validBody(body.value) || !recipient.value || limited();
            show(limited() ? "OnlineQuotaReached" : !recipient.value ? "OnlineNoFriends"
                : body.value && !validBody(body.value) ? "OnlineLetterInvalid" : "");
        });
        onAction(root, {refresh: () => ui.go("compose")});
        root.querySelector(".pocket-close").addEventListener("click", () => {
            pending = null;
            draft.body = "";
        });
        form.addEventListener("submit", event => {
            event.preventDefault();
            if (submit.disabled) return;
            if (state !== "retry") {
                if (!validBody(body.value) || !recipient.value || limited()) return;
                pending = {recipient: recipient.value, body: body.value};
                ui.go("compose/retry");
                return;
            }
            if (pending || !confirmed) {
                confirmed = pending ?? example();
                quotas.set(confirmed.recipient, Math.min(quotaFor(confirmed.recipient) + 1, 10));
                const messages = sentLetters.get(confirmed.recipient) ?? [];
                messages.push(confirmed.body);
                sentLetters.set(confirmed.recipient, messages);
                draft.recipient = confirmed.recipient;
                draft.body = "";
                pending = null;
            }
            ui.go("compose/sent");
        });
    });

    const letters = [bodyExample, inviteExample];
    addScreen("incoming", "letters", "OnlineIncomingLetters", {default: ["Непрочитанные", "Unread"], opened: ["Письмо раскрыто", "Expanded"],
        loading, error, read: ["Все прочитаны", "All read"]}, (state, _, __, ui) => onlineFrame(ui, "OnlineIncomingLetters", `
        <div class="stack letter">
            <div class="online-person">${sprite(guestPet, 48, 8, 5)}<h3>miso</h3>
                <span class="letter-total">${label(["Писем: {0}", "Letters: {0}"], letters.length)}</span></div>
            <section class="stack incoming-list pocket-display pocket-body pocket-scroll"
                tabindex="0" aria-label="${label("OnlineIncomingLetters")}">
                ${letters.map((letter, index) => {
                    const read = state === "read" || demo.incomingRead.has(index)
                        || (state === "opened" && index === 0);
                    return `<details${attrs({open: state === "opened" && index === 0, "data-letter": index})}>
                        <summary><time>${h(dateTime(18, 10 + index * 6))}</time>
                            <span data-read="${read}">${label(read ? "OnlineRead" : "OnlineUnread")}</span>${pixelIcon("arrow-right")}</summary>
                        <p>${label(letter)}</p></details>`;
                }).join("")}
            </section>
            ${control("OnlineReadAll", {action: "read-all", className: "primary",
                disabled: state === "read" || demo.incomingRead.size === letters.length})}
        </div>`, {busy: state === "loading", message: state === "error" ? "OnlineRequestFailed" : null,
            close: ui.route(state === "read" || demo.incomingRead.size === letters.length ? "scene" : "scene/guest")}), (state, root) => {
        const show = bindSpeaker(root);
        if (state === "loading") return;
        if (state === "opened") demo.incomingRead.add(0);
        let failNext = state === "error";
        function confirm(indices) {
            if (failNext) {
                failNext = false;
                show("OnlineRequestFailed");
                return false;
            }
            indices.forEach(index => {
                demo.incomingRead.add(index);
                const output = root.querySelector(`[data-letter="${index}"] [data-read]`);
                output.dataset.read = "true";
                output.textContent = t("OnlineRead");
            });
            if (demo.incomingRead.size === letters.length) {
                root.querySelector(".pocket-close").href = "#pocket-scene";
                root.querySelector('[data-action="read-all"]').disabled = true;
            }
            show("OnlineDone");
            return true;
        }
        root.querySelectorAll("[data-letter]").forEach(details => {
            details.addEventListener("toggle", () => {
                if (!details.isConnected || !details.open || state === "read") return;
                const index = Number(details.dataset.letter);
                if (demo.incomingRead.has(index)) return;
                confirm([index]);
            });
        });
        onAction(root, {"read-all": () => confirm(letters.map((_, index) => index))});
    });
})();
