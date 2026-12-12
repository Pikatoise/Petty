"use strict";

const catalog = (() => {
    const data = window.pettyData;
    const views = new Map();
    const groups = [
        ["pocket", ["Pocket · Первый запуск и рабочий стол", "Pocket · Setup and desktop"]],
        ["pocket-online", ["Pocket · Аккаунт и друзья", "Pocket · Account and friends"]],
        ["pocket-letters", ["Pocket · Письма", "Pocket · Letters"]]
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
        {title: name, "aria-label": t(name), ...options, className: `square ${options?.className ?? ""}`}
    );
    const pixelIcon = name => `<span class="pocket-icon" aria-hidden="true"><img
        src="icons/${name}.png" width="24" height="24" alt=""></span>`;
    const field = (key, content) => `<label class="field">${label(key)}${content}</label>`;
    const input = values => `<input${attrs(values)}>`;
    const option = (value, text, selected) => `<option${attrs({value, selected})}>${h(text)}</option>`;
    const actions = (...contents) => `<div class="actions">${contents.join("")}</div>`;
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
    const initialNeeds = () => ({satiety: 90, happiness: 88});
    const demo = {
        needs: initialNeeds(), initialNeeds,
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
    function current() {
        const [requestedId, requestedState, ...requestedContext] = location.hash.slice(1).split("/");
        const id = views.has(requestedId) ? requestedId : "pocket-tutorial";
        const view = views.get(id);
        const context = id === requestedId ? requestedContext : [];
        const state = id === requestedId && Object.hasOwn(view.states, requestedState) ? requestedState : Object.keys(view.states)[0];
        return {id, view, state, context};
    }

    function hrefFor(id, state) {
        return state === Object.keys(views.get(id).states)[0] ? id : `${id}/${state}`;
    }

    function renderNavigation(id) {
        const empty = !navigation.childElementCount;
        const open = new Set([...navigation.querySelectorAll("details[open]")].map(group => group.dataset.group));
        const link = (route, title) => `<a href="#${route}"${attrs({"aria-current": route === id ? "page" : null})}>${label(title)}</a>`;
        navigation.innerHTML = groups.map(([group, title]) => {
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
        document.documentElement.lang = locale.value;
        document.title = `${t(view.title)} · Petty UI`;
        byId("skip").textContent = t(["К макету", "Skip to preview"]);
        byId("language-label").textContent = t("Language");
        byId("edition").textContent = t(view.presentation.edition ?? ["Текущий интерфейс", "Current interface"]);
        byId("page-title").textContent = t(view.title);
        navigation.setAttribute("aria-label", t(["Экраны", "Screens"]));
        byId("states").setAttribute("aria-label", t(["Состояния экрана", "Screen states"]));
        renderNavigation(id);
        byId("states").innerHTML = Object.keys(view.states).length > 1
            ? Object.entries(view.states).map(([key, name]) =>
                `<a class="state-link" href="#${h(context.length ? [id, key, ...context].join("/") : hrefFor(id, key))}"${attrs({
                    "aria-current": key === state ? "page" : null})}>${label(name)}</a>`
            ).join("")
            : "";
        stage.innerHTML = view.render(state, previous, context);
        previous = {id, state, context};
        view.bind?.(state, stage);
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
    return {add, data, demo, t, h, label, attrs, control, button, icon, field, input, option, actions,
        sprite, spriteRoot, defaultPet, guestPet, object, go, render, onAction, locale, pixelIcon,
        bondStates, bondThresholds, settingsBond};
})();
