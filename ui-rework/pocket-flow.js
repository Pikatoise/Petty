"use strict";

const pocketFlow = (() => {
    const {add, attrs, icon, label, pixelIcon, go} = catalog;
    const initialFocus = {"data-initial-focus": true};
    const route = path => `pocket-${path}`;
    const close = (href, options) => icon(pixelIcon("close-circle"), "Close", {href, className: "pocket-close", ...options});
    const arrow = (direction, name, options) => icon(pixelIcon(`arrow-${direction}`), name, options);

    function frame(title, content, {width = 520, close: destination = "pocket-scene", className = "", titleAccessory = ""} = {}) {
        return `<section class="petty pocket-window pocket-flow stack ${className}" aria-label="${label(title)}"
                ${attrs({style: `--window-width:${width}px`})}>
            <header class="pocket-heading"><h2>${label(title)}</h2>${titleAccessory}
                ${close(destination)}</header>
            ${content}
        </section>`;
    }

    function addScreen(id, group, title, states, view, bind, {preserveSource = false} = {}) {
        let pocketUI;
        add(route(id), ["online", "letters"].includes(group) ? `pocket-${group}` : "pocket", title, states,
            (state, previous, context) => {
                const source = preserveSource && ["pocket-settings", "pocket-tray"].includes(context[0])
                    ? context.slice(0, 2) : [];
                const destination = path => {
                    const [screen, requestedState] = path.split("/");
                    return source.length && ["account", "friends", "history"].includes(screen)
                        ? route([screen, requestedState ?? (screen === "account" ? "login" : "default"), ...source].join("/")) : route(path);
                };
                pocketUI = {route: destination, frame, go: path => go(destination(path)), source, previous};
                return view(state, previous, context, pocketUI);
            }, (state, root) => bind?.(state, root, pocketUI),
            {edition: ["Макет Pocket", "Pocket preview"]});
    }

    return {addScreen, route, close, arrow, initialFocus, frame};
})();
