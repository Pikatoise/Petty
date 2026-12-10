"use strict";

const catalog = (() => {
    const data = window.pettyData;
    const views = new Map();
    const groups = [
        ["onboarding", ["Первый запуск", "Getting started"]],
        ["desktop", ["Питомец и настройки", "Pet and settings"]],
        ["online", ["Аккаунт и друзья", "Account and friends"]],
        ["letters", ["Письма", "Letters"]],
        ["system", ["Системные окна", "System windows"]],
        ["pocket", ["Pocket · Питомец и настройки", "Pocket · Pet and settings"]]
    ];
    const byId = id => document.getElementById(id);
    const stage = byId("stage");
    const locale = byId("language");
    const navigation = byId("navigation");
    const t = (key, ...args) => {
        const label = Array.isArray(key) ? key[locale.value === "en" ? 1 : 0] : data.strings[locale.value][key] ?? key;
        return label.replace(/\{(\d+)(?::[^}]+)?\}/g, (match, index) => args[index] ?? match);
    };
    const h = value => String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
    const label = (key, ...args) => h(t(key, ...args));
    const attrs = values => Object.entries(values).map(([name, value]) => {
        if (value === true) return ` ${name}`;
        if (value === false || value == null) return "";
        return ` ${name}="${h(value)}"`;
    }).join("");
    const control = (key, options = {}) => button(label(key), options);
    const button = (text, {href, action, className = "", disabled, title, type = "button", ...rest} = {}) => {
        const classValue = `control ${className}`.trim();
        const shared = {class: classValue, "data-action": action, title: title && t(title), ...rest};
        return href && !disabled
            ? `<a${attrs({href: `#${href}`, ...shared})}>${text}</a>`
            : `<button${attrs({type, disabled, ...shared})}>${text}</button>`;
    };
    const icon = (glyph, name, options) => button(
        `<span aria-hidden="true">${glyph}</span>`,
        {...options, className: `square ${options?.className ?? ""}`, title: name, "aria-label": t(name)}
    );
    const pixelIcon = name => `<span class="pocket-icon" aria-hidden="true"><img
        src="icons/${name}.png" width="24" height="24" alt=""></span>`;
    const field = (key, content) => `<label class="field">${label(key)}${content}</label>`;
    const input = values => `<input${attrs(values)}>`;
    const option = (value, text, selected) => `<option${attrs({value, selected})}>${h(text)}</option>`;
    const actions = (...contents) => `<div class="actions">${contents.join("")}</div>`;
    const status = (key, className = "error") => `<p class="online-status ${className}" data-status role="status">${key ? label(key) : ""}</p>`;
    const feedback = (key, className = "error") => {
        const output = stage.querySelector("[data-status]");
        output.className = `online-status ${className}`;
        output.textContent = t(key);
    };
    const spriteRoot = "../assets/sprites/";
    const defaultPet = "assets/sprites/packs/british-shorthair/british-shorthair-blue.png";
    const guestPet = "assets/sprites/mail-packs/british-shorthair/british-shorthair-blue-mail.png";
    const sprite = (image = defaultPet, size = 96, frame = 0, rows = 8, name = "", idle = false) => {
        const x = frame % 8 * size;
        const y = Math.floor(frame / 8) * size;
        const style = `--sprite-size:${size}px;background-image:url('../${image}');background-size:${size * 8}px ${size * rows}px;background-position:-${x}px -${y}px`;
        return `<span class="sprite${idle ? " sprite-idle" : ""}"${attrs({style, "aria-hidden": name ? undefined : "true",
            role: name ? "img" : undefined, "aria-label": name || undefined})}></span>`;
    };
    const object = (filename, name = "") => `<img class="object" src="${spriteRoot}${filename}.png" alt="${h(name)}">`;
    const windowFrame = (title, body, {width, close = "overview", className = "", titleAccessory = ""} = {}) => `
        <section class="petty window ${className}" aria-label="${label(title)}"${attrs({style: width && `--window-width:${width}px`})}>
            <header class="titlebar">
                <span><img src="${spriteRoot}tray-cat.png" alt="">${label(title)}</span>
                ${titleAccessory}
                <a href="#${h(close)}" aria-label="${label("Close")}" title="${label("Close")}">×</a>
            </header>
            <div class="window-content">${body}</div>
        </section>`;
    const demo = {
        name: "Kitty", pet: data.variants.find(item => item.character === "british-shorthair-blue"),
        signedIn: false, language: "system", autostart: true, bowl: 1, incomingRead: new Set(),
        people: {friends: ["miso", "luna"], incoming: ["poppy"], outgoing: ["hazel"], blocked: ["fern"]},
        account: "petty_demo", contact: "miso"
    };
    const bondThresholds = {play: 3, greeting: 5, rename: 9};
    const bondStates = {
        "bond-near": ["Привязанность 8/9", "Bond 8/9"],
        "bond-ready": ["Привязанность 9/9", "Bond 9/9"]
    };
    function settingsBond(state) {
        const maximum = bondThresholds.rename;
        const pointsByState = {"bond-near": 8, "bond-ready": maximum, renamed: maximum, invalid: maximum, save: maximum};
        const points = pointsByState[state] ?? 2;
        const canRename = points >= maximum;
        const description = canRename ? "BondClose" : points >= bondThresholds.greeting ? "BondGreeting"
            : points >= bondThresholds.play ? "BondFamiliar" : "BondNew";
        return {points, maximum, canRename, description: t(description, points, maximum)};
    }
    const add = (id, group, title, states, render, bind, presentation = {}) =>
        views.set(id, {group, title, states, render, bind, presentation});
    const destinations = ["tutorial", "creator", "settings", "friends", "compose", "incoming"];
    const descriptions = [
        ["Четыре страницы знакомства", "Four guided steps"],
        ["Вид, порода, окрас и имя", "Species, breed, coat and name"],
        ["Питомец и параметры запуска", "Pet and app preferences"],
        ["Списки, запросы и история", "Lists, requests and history"],
        ["Получатель, текст и отправка", "Recipient, draft and sending"],
        ["Письма от питомца-гостя", "Letters from a visiting pet"]
    ];
    const thumbnails = [
        ["TutorialHeading1", "TutorialNext"],
        ["BreedLabel", "NameLabel"],
        ["PetSettings", "ProgramSettings"],
        ["OnlineFriends", "OnlineIncomingRequests"],
        ["OnlineRecipient", "OnlineLetterBody", "OnlineSend"],
        ["OnlineUnread", "OnlineReadAll"]
    ];

    function overview() {
        return `<div class="gallery">${destinations.map((route, index) => {
            const title = views.get(route).title;
            const art = `<div class="gallery-art" aria-hidden="true">
                <div class="mini-window">${label(title)}
                    ${index < 2 ? sprite(defaultPet, 49) : ""}
                    ${thumbnails[index].map(key => `<span>${label(key)}</span>`).join("")}
                </div>
            </div>`;
            return `<a class="gallery-card" href="#${route}">${art}<strong>${label(title)}</strong><small>${label(descriptions[index])}</small></a>`;
        }).join("")}</div>`;
    }

    function current() {
        const [id, requestedState, ...context] = location.hash.slice(1).split("/");
        const view = views.get(id);
        if (!view) return {id: "overview"};
        const state = Object.hasOwn(view.states, requestedState) ? requestedState : Object.keys(view.states)[0];
        return {id, view, state, context};
    }

    function hrefFor(id, state) {
        return state === Object.keys(views.get(id).states)[0] ? id : `${id}/${state}`;
    }

    function renderNavigation(id) {
        const empty = !navigation.childElementCount;
        const open = new Set([...navigation.querySelectorAll("details[open]")].map(group => group.dataset.group));
        const link = (route, title) => `<a href="#${route}"${attrs({"aria-current": route === id ? "page" : null})}>${label(title)}</a>`;
        navigation.innerHTML = link("overview", ["Обзор", "Overview"]) + groups.map(([group, title]) => {
            const active = views.get(id)?.group === group;
            const links = [...views].filter(([, view]) => view.group === group)
                .map(([route, view]) => link(route, view.title)).join("");
            return `<details data-group="${group}"${attrs({open: active || open.has(group) || (empty && matchMedia("(min-width: 901px)").matches)})}>
                <summary>${label(title)}</summary>${links}</details>`;
        }).join("");
    }

    let previous;
    function render({focus = false, focusId} = {}) {
        const {id, view, state, context} = current();
        const isOverview = id === "overview";
        const title = view?.title ?? ["Интерфейс Petty", "Petty interface"];
        document.documentElement.lang = locale.value;
        document.title = `${t(title)} · Petty UI`;
        byId("skip").textContent = t(["К макету", "Skip to preview"]);
        byId("language-label").textContent = t("Language");
        byId("edition").textContent = t(view?.presentation.edition ?? ["Текущий интерфейс", "Current interface"]);
        byId("page-title").textContent = t(title);
        byId("page-summary").textContent = isOverview
            ? t(["Выберите экран, переключайте его состояния или пройдите сценарий на демоданных.", "Pick a screen to explore its states or try a flow with sample data."])
            : "";
        navigation.setAttribute("aria-label", t(["Экраны", "Screens"]));
        byId("states").setAttribute("aria-label", t(["Состояния экрана", "Screen states"]));
        renderNavigation(id);
        byId("states").innerHTML = view && !view.presentation.customNavigation && Object.keys(view.states).length > 1
            ? Object.entries(view.states).map(([key, name]) =>
                `<a class="state-link" href="#${h(context.length ? [id, key, ...context].join("/") : hrefFor(id, key))}"${attrs({
                    "aria-current": key === state ? "page" : null})}>${label(name)}</a>`
            ).join("")
            : "";
        stage.classList.toggle("overview", isOverview);
        stage.classList.toggle("studies-stage", Boolean(view?.presentation.customNavigation));
        stage.innerHTML = view ? view.render(state, previous, context) : overview();
        previous = {id, state, context};
        view?.bind?.(state, stage);
        if (focusId) byId(focusId)?.focus({preventScroll: true});
        if (focus && !stage.querySelector("[data-initial-focus]")?.matches(":focus")) {
            const target = stage.querySelector("[data-initial-focus]") ?? byId("page-title");
            target.focus({preventScroll: true});
            if (target === byId("page-title")) target.scrollIntoView({block: "nearest"});
        }
    }

    function go(route) {
        if (location.hash === `#${route}`) render();
        else location.hash = route;
    }

    function start() {
        window.addEventListener("hashchange", () => render({focus: true}));
        locale.addEventListener("change", () => render());
        byId("skip").addEventListener("click", event => {
            event.preventDefault();
            byId("preview").focus();
        });
        render();
    }

    function onAction(root, handlers) {
        for (const target of root.querySelectorAll("[data-action]")) {
            const handler = handlers[target.dataset.action];
            if (handler) target.addEventListener("click", event => handler(target, event));
        }
    }

    document.addEventListener("DOMContentLoaded", start);
    return {add, data, demo, t, h, label, attrs, control, button, icon, field, input, option, actions, status,
        feedback, sprite, spriteRoot, defaultPet, guestPet, object, windowFrame, go, render, onAction, locale, pixelIcon,
        bondStates, bondThresholds, settingsBond};
})();
