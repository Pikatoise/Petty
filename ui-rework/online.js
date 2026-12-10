"use strict";

(() => {
    const {add, demo, t, h, label, attrs, control, icon, field, input, option, actions, status,
        feedback, sprite, defaultPet, guestPet, windowFrame, go, render, onAction, locale} = catalog;
    const normal = ["Обычное", "Default"];
    const empty = ["Пусто", "Empty"];
    const loading = ["Загрузка", "Loading"];
    const error = ["Ошибка", "Error"];
    const bodyExample = ["Привет! Сегодня у окна было солнечно, и Мисо весь день грелся на подоконнике.",
        "Hi! It was sunny by the window today, and Miso spent the afternoon on the sill."];
    const responseExample = ["Привет! Спасибо за письмо. Передавай Мисо привет от Китти.",
        "Hi! Thanks for the letter. Say hello to Miso for Kitty."];
    const inviteExample = ["Заглядывай в гости. У нас новое любимое место для сна!",
        "Come visit sometime. We have a new favorite napping spot!"];
    const dateTime = (hour = 18, minute = 24) => new Intl.DateTimeFormat(locale.value, {
        dateStyle: "short", timeStyle: "short", timeZone: "UTC"
    }).format(new Date(Date.UTC(2026, 11, 5, hour, minute)));

    const authMessages = {
        invalid: "OnlineInvalidCredentials", "registration-invalid": "OnlineRegistrationInvalid", taken: "OnlineLoginTaken",
        registered: "OnlineRegistered", expired: "OnlineSessionEnded", loading: "OnlineWorking",
        "logout-offline": "OnlineLogoutUnconfirmed", error: "OnlineRequestFailed"
    };
    let authLogin = "";
    add("account", "online", "OnlineAccount", {
        login: "OnlineSignInPage", registration: "OnlineRegistrationPage",
        invalid: ["Неверные данные", "Invalid credentials"], "registration-invalid": ["Ошибка регистрации", "Invalid registration"],
        taken: ["Логин занят", "Login taken"], registered: ["Аккаунт создан", "Registered"],
        expired: ["Сессия истекла", "Session ended"], loading, error, "logout-offline": ["Выход без сети", "Offline sign-out"],
        offline: ["Онлайн не настроен", "Online unavailable"]
    }, state => {
        if (state === "offline") {
            return windowFrame("OnlineAccount", `<div class="stack"><p>${label("OnlineNotConfigured")}</p>
                ${actions(control("OK", {href: "settings"}))}</div>`, {width: 425, close: "settings", className: "native-window"});
        }
        const registering = ["registration", "registration-invalid", "taken"].includes(state);
        const busy = state === "loading";
        const authTitle = registering ? "OnlineRegistrationPage" : "OnlineSignInPage";
        const password = (id, hint) => input({id, name: id, type: "password", maxlength: 128,
            autocomplete: "off", disabled: busy, title: t(hint)});
        return windowFrame("OnlineAccount", `
            <section class="stack auth-view">
                <h2>${label(authTitle)}</h2>
                <form class="stack" autocomplete="off">
                    ${field("OnlineLogin", input({name: "login", maxlength: 32, value: authLogin, disabled: busy,
                        title: t("OnlineLoginHint"), autocapitalize: "none", spellcheck: "false"}))}
                    ${field("OnlinePassword", password("password", "OnlinePasswordHint"))}
                    ${registering ? field("OnlineConfirmPassword", password("confirm", "OnlineConfirmPasswordHint")) : ""}
                    ${control(registering ? "OnlineRegister" : "OnlineSignIn", {type: "submit", disabled: busy})}
                </form>
                ${status(authMessages[state], state === "registered" || busy ? "muted" : "error")}
                <nav class="auth-tabs" aria-label="${label("OnlineAccount")}">
                    ${control("OnlineSignInPage", {href: "account", className: registering ? "subtle" : "primary",
                        "aria-current": registering ? null : "page"})}
                    ${control("OnlineRegistrationPage", {href: "account/registration", className: registering ? "primary" : "subtle",
                        "aria-current": registering ? "page" : null})}
                </nav>
            </section>`, {width: 380, close: "scene"});
    }, (state, root) => {
        const form = root.querySelector("form");
        if (!form) return;
        form.elements.login.addEventListener("input", () => { authLogin = form.elements.login.value; });
        form.addEventListener("submit", event => {
            event.preventDefault();
            const {login, password, confirm} = form.elements;
            const validLogin = /^[a-z\d_]{3,32}$/i.test(login.value.trim());
            const validPassword = password.value.length >= 12;
            if (confirm) {
                if (!validLogin || !validPassword || password.value !== confirm.value) {
                    feedback("OnlineRegistrationInvalid");
                } else if (login.value.trim().toLowerCase() === "miso") {
                    feedback("OnlineLoginTaken");
                } else {
                    go("account/registered");
                }
                return;
            }
            if (!validLogin || !validPassword) {
                feedback("OnlineInvalidCredentials");
                return;
            }
            demo.account = login.value.trim();
            demo.signedIn = true;
            go("friends");
        });
    });

    const sections = [
        ["friends", "OnlineFriends", [["◷", "OnlineConversation", "history"], ["⊘", "OnlineBlock", "block"], ["−", "OnlineRemove", "remove"]]],
        ["incoming", "OnlineIncomingRequests", [["✓", "OnlineAccept", "accept"], ["×", "OnlineDecline", "decline"]]],
        ["outgoing", "OnlineOutgoingRequests", [["×", "OnlineCancelRequest", "cancel"]]],
        ["blocked", "OnlineBlockedUsers", [["↶", "OnlineUnblock", "unblock"]]]
    ];
    const expanded = new Set(["friends"]);
    const friendStates = {
        default: normal, empty, loading, error, add: "OnlineAddFriend", remove: "OnlineRemove", block: "OnlineBlock",
        "unknown-user": ["Пользователь недоступен", "User unavailable"], duplicate: ["Повторный запрос", "Duplicate request"]
    };
    function friendRow(person, items, type) {
        const buttons = items.map(([glyph, text, action]) =>
            icon(glyph, text, {action, "data-person": person, "data-type": type, className: "subtle"}));
        return `<div class="social-row">
            <div class="profile">${sprite(defaultPet, 42)}
                <div><strong>${h(person)}</strong><small class="muted">${label("Breed-british-shorthair")}</small></div>
            </div>
            ${actions(...buttons)}
        </div>`;
    }

    add("friends", "online", "OnlineAccountAndFriends", friendStates, state => {
        const adding = ["add", "unknown-user", "duplicate"].includes(state);
        const modal = adding || state === "remove" || state === "block";
        const contents = sections.map(([id, title, buttons]) => {
            const people = ["empty", "loading"].includes(state) ? [] : demo.people[id];
            const open = expanded.has(id) || state === "empty";
            return `<details class="social-group" data-section="${id}"${attrs({open})}>
                <summary>${label(title)} (${people.length})</summary>
                <div>${people.length ? people.map(person => friendRow(person, buttons, id)).join("")
                    : `<p class="muted">${label("OnlineEmpty")}</p>`}</div>
            </details>`;
        }).join("");
        const modalTitle = adding ? "OnlineAddFriend" : state === "block" ? "OnlineBlock" : "OnlineRemove";
        const errorKey = {duplicate: "OnlineFriendExists", "unknown-user": "OnlineUserUnavailable"}[state];
        const dashboardStatus = {loading: "OnlineWorking", error: "OnlineRequestFailed"}[state];
        return windowFrame("OnlineAccount", `<div class="modal-layer">
            <section class="stack"${attrs({inert: modal})}>
                <div class="inline-title"><h2>${h(demo.account)}</h2>${icon("↪", "OnlineLogout", {action: "logout", className: "subtle"})}</div>
                <div>${control("OnlineAddFriend", {href: "friends/add", disabled: state === "loading"})}</div>
                ${!modal ? status(dashboardStatus, state === "loading" ? "muted" : "error") : ""}
                ${contents}
            </section>
            ${modal ? `<div class="modal-liner" role="dialog" aria-modal="true" aria-labelledby="modal-heading">
                <div class="panel stack">
                    <div class="inline-title"><h3 id="modal-heading">${label(modalTitle)}</h3>
                        ${icon("×", "OnlineClose", {href: "friends", className: "subtle"})}</div>
                    <form class="stack">
                        ${adding ? field("OnlineExactLogin", input({name: "login", maxlength: 32, "data-initial-focus": true,
                            autocomplete: "off", autocapitalize: "none", spellcheck: "false"}))
                            : `<p>${label(state === "block" ? "OnlineConfirmBlock" : "OnlineConfirmRemove", demo.contact)}</p>`}
                        ${status(errorKey)}
                        ${actions(control("OnlineCancel", {href: "friends", "data-initial-focus": !adding}),
                            control(adding ? "OnlineAdd" : modalTitle, {type: "submit"}))}
                    </form>
                </div>
            </div>` : ""}
        </div>`, {width: 520, close: "scene"});
    }, (state, root) => {
        for (const section of root.querySelectorAll("details")) {
            if (state !== "empty") {
                section.addEventListener("toggle", () => {
                    if (section.open) expanded.add(section.dataset.section);
                    else expanded.delete(section.dataset.section);
                });
            }
        }
        const choose = (person, route) => {
            demo.contact = person;
            go(route);
        };
        const removeFrom = (type, person) => {
            demo.people[type] = demo.people[type].filter(login => login !== person);
        };
        const removeRow = target => {
            removeFrom(target.dataset.type, target.dataset.person);
            render();
            root.querySelector(`[data-section="${target.dataset.type}"] summary`)?.focus();
            feedback("OnlineDone", "muted");
        };
        onAction(root, {
            history: target => choose(target.dataset.person, "history"),
            remove: target => choose(target.dataset.person, "friends/remove"),
            block: target => choose(target.dataset.person, "friends/block"),
            accept: target => {
                demo.people.friends.push(target.dataset.person);
                removeRow(target);
            },
            decline: removeRow, cancel: removeRow, unblock: removeRow,
            logout: () => { demo.signedIn = false; authLogin = ""; go("account"); }
        });
        const modal = root.querySelector("[role=dialog]");
        if (!modal) return;
        modal.querySelector("[data-initial-focus]").focus({preventScroll: true});
        modal.addEventListener("keydown", event => {
            if (event.key === "Escape") go("friends");
            if (event.key !== "Tab") return;
            const controls = [...modal.querySelectorAll("a[href], input, button")];
            const edge = event.shiftKey ? controls[0] : controls.at(-1);
            if (document.activeElement === edge) {
                event.preventDefault();
                (event.shiftKey ? controls.at(-1) : controls[0]).focus();
            }
        });
        modal.querySelector("form").addEventListener("submit", event => {
            event.preventDefault();
            const name = event.target.elements.login?.value.trim().toLowerCase();
            if (name !== undefined) {
                if (!/^[a-z\d_]{3,32}$/.test(name) || name === demo.account.toLowerCase()) {
                    feedback("OnlineUserUnavailable");
                    return;
                }
                if (Object.values(demo.people).some(people => people.includes(name))) {
                    feedback("OnlineFriendExists");
                    return;
                }
                demo.people.outgoing.push(name);
                expanded.add("outgoing");
            } else {
                removeFrom("friends", demo.contact);
                if (state === "block") demo.people.blocked.push(demo.contact);
            }
            go("friends");
        });
    });

    const bubbles = (messages, older = false) => messages.map((message, index) => {
        const outgoing = index % 2 === 1;
        return `<article class="panel stack-tight message${outgoing ? " outbound" : ""}">
            <p>${label(message)}</p>
            <small class="muted">${h(dateTime(older ? 16 : 18, 12 + index * 6))}</small>
            ${outgoing ? `<small class="muted">${index === messages.length - 1 && !older ? label("OnlineUnread")
                : label("OnlineReadAtFormat", dateTime(18, 25))}</small>` : ""}
        </article>`;
    }).join("");

    add("history", "online", "OnlineConversation", {default: normal, empty, loading, error,
        older: ["Ранние письма", "Older letters"], removed: ["Переписка недоступна", "Conversation unavailable"]},
    state => windowFrame("OnlineAccount", `<div class="stack history-view">
        <div class="actions start">${icon("←", "OnlineBack", {href: "friends", className: "subtle"})}<h2>${h(demo.contact)}</h2></div>
        ${["loading", "error", "removed"].includes(state) ? status({loading: "OnlineWorking", error: "OnlineRequestFailed",
            removed: "OnlineFriendRequired"}[state], state === "loading" ? "muted" : "error") : ""}
        ${state === "error" ? control("OnlineRetry", {href: "history"}) : ""}
        <section class="history-list" id="history-list" tabindex="0" aria-label="${label("OnlineConversation")}">
            ${state === "empty" ? `<p class="muted">${label("OnlineEmpty")}</p>` : ""}
            ${state === "older" ? bubbles([inviteExample, responseExample], true) : ""}
            ${["default", "older", "error"].includes(state) ? bubbles([bodyExample, responseExample, inviteExample, responseExample]) : ""}
        </section>
    </div>`, {width: 520, close: "scene"}), (state, root) => {
        if (state !== "default") return;
        const list = root.querySelector("#history-list");
        list.scrollTop = list.scrollHeight;
        list.addEventListener("scroll", () => {
            if (list.scrollTop === 0 && list.scrollHeight > list.clientHeight) go("history/older");
        }, {passive: true});
    });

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
    add("compose", "letters", "OnlineCompose", composeStates, state => {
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
        const composeStatus = {loading: "OnlineWorking", "no-friends": "OnlineNoFriends", invalid: "OnlineLetterInvalid",
            limit: "OnlineQuotaReached", sent: "OnlineLetterSent", retry: "OnlineRequestFailed",
            error: "OnlineRequestFailed", removed: "OnlineFriendRequired"}[state] ??
            (limited ? "OnlineQuotaReached" : !available ? "OnlineNoFriends" : "");
        return windowFrame("OnlineCompose", `<form class="stack compose-view">
            <h2>${label("OnlineCompose")}</h2>
            ${field("OnlineRecipient", `<select id="letter-recipient" name="recipient"${attrs({disabled: frozen || busy || !available})}>${available
                ? (frozen ? [recipient] : people).map(person => option(person, person, person === recipient)).join("") : option("", "—", true)}</select>`)}
            ${available ? `<p>${label("OnlineQuotaFormat", quota, 10)}</p>` : ""}
            <div>${control("OnlineRefresh", {action: "refresh", disabled: busy || frozen || !available})}</div>
            ${field("OnlineLetterBody", `<textarea name="body"${attrs({readonly: frozen, disabled: busy})}>${h(active.body)}</textarea>`)}
            <p class="muted">${label("OnlineLetterNotice")}</p>
            <div>${control(retry ? "OnlineRetry" : "OnlineSend", {type: "submit", disabled: !retry && (!validBody(active.body) || sent || busy || limited || !available)})}</div>
            ${retry ? `<p>${label("OnlineSendRetry")}</p>` : ""}
            ${status(composeStatus, busy || sent || state === "no-friends" ? "muted" : "error")}
        </form>`, {close: "scene/hover"});
    }, (state, root) => {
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
            submit.disabled = !validBody(body.value) || !recipient.value || limited();
            feedback(limited() ? "OnlineQuotaReached" : !recipient.value ? "OnlineNoFriends"
                : body.value && !validBody(body.value) ? "OnlineLetterInvalid" : "");
        });
        onAction(root, {refresh: () => go("compose")});
        form.addEventListener("submit", event => {
            event.preventDefault();
            if (submit.disabled) return;
            if (state !== "retry") {
                if (!validBody(body.value) || !recipient.value || limited()) return;
                pending = {recipient: recipient.value, body: body.value};
                go("compose/retry");
                return;
            }
            if (pending || !confirmed) {
                confirmed = pending ?? example();
                quotas.set(confirmed.recipient, Math.min(quotaFor(confirmed.recipient) + 1, 10));
                draft.recipient = confirmed.recipient;
                draft.body = "";
                pending = null;
            }
            go("compose/sent");
        });
    });

    const letters = [bodyExample, inviteExample];
    const isRead = (state, index) => state === "read" || (state === "default" && demo.incomingRead.has(index));
    add("incoming", "letters", "OnlineIncomingLetters", {default: ["Непрочитанные", "Unread"], opened: ["Письмо раскрыто", "Expanded"],
        loading, error, read: ["Все прочитаны", "All read"]}, state => windowFrame("OnlineIncomingLetters", `
        <div class="stack letter">
            <h2>${label("OnlineIncomingLetters")}</h2>
            <div class="profile">${sprite(guestPet, 50, 8, 5)}<strong>miso</strong></div>
            <section class="stack incoming-list" aria-label="${label("OnlineIncomingLetters")}">
                ${letters.map((letter, index) => {
                    const read = isRead(state, index) || (state === "opened" && index === 0);
                    return `<details${attrs({open: state === "opened" && index === 0, "data-letter": index})}>
                        <summary><time>${h(dateTime(18, 10 + index * 6))}</time> · <span data-read>${label(read ? "OnlineRead" : "OnlineUnread")}</span></summary>
                        <p>${label(letter)}</p></details>`;
                }).join("")}
            </section>
            <div>${control("OnlineReadAll", {action: "read-all", disabled: state === "loading"})}</div>
            ${status({loading: "OnlineWorking", error: "OnlineRequestFailed"}[state], state === "loading" ? "muted" : "error")}
        </div>`, {close: state === "read" ? "scene" : "scene/guest"}), (state, root) => {
        if (state === "loading") return;
        if (state === "opened") demo.incomingRead.add(0);
        root.querySelectorAll("[data-letter]").forEach(details => {
            details.addEventListener("toggle", () => {
                if (!details.open) return;
                demo.incomingRead.add(Number(details.dataset.letter));
                details.querySelector("[data-read]").textContent = t("OnlineRead");
                feedback("OnlineDone", "muted");
            });
        });
        onAction(root, {"read-all": () => {
            letters.forEach((_, index) => demo.incomingRead.add(index));
            go("incoming/read");
        }});
    });
})();
