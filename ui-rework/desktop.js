"use strict";

(() => {
    const {data, demo, t, h, label, attrs, control, button, icon, input, actions, pixelIcon,
        sprite, spriteRoot, defaultPet, guestPet, object, onAction} = catalog;
    const normal = ["Обычное", "Default"];
    const debugGroup = ["Панель разработчика (Debug)", "Developer panel (Debug)"];
    const {resetCreator, notifications, bindNotifications, speakerNotice, observeNotice} = petCreator;
    const {addScreen, arrow, initialFocus} = pocketFlow;
    const trayIcon = `<img src="${spriteRoot}tray-cat.png" alt="">`;
    const needIcon = (name, alt = "") => `<img src="icons/reward-${name}.svg" width="24" height="24" alt="${h(alt)}">`;
    function trayHeader() {
        return `<p class="tray-title">${trayIcon}Petty</p>
            <div class="tray-needs">
                <span>${needIcon("heart", t("DebugHappiness"))} ${demo.needs.happiness}/100</span>
                <span aria-hidden="true">|</span>
                <span>${needIcon("food", t("DebugSatiety"))} ${demo.needs.satiety}/100</span>
            </div>`;
    }
    const trayNetwork = ["Сеть", "Network"];
    const trayExit = ["Выйти", "Exit"];

    const tutorialPages = {welcome: 1, feeding: 2, interaction: 3, tray: 4, replay: 1, "save-error": 4};
    addScreen("tutorial", "pocket", "TutorialTitle", {
        welcome: ["Знакомство", "Welcome"], feeding: ["Кормление", "Feeding"], interaction: ["Взаимодействия", "Interaction"],
        tray: ["Трей", "Tray"], replay: ["Повторный просмотр", "Replay"], "save-error": ["Ошибка сохранения", "Save error"]
    }, (state, _, [source, sourceState], ui) => {
        const page = tutorialPages[state];
        const replay = state === "replay" || source === "pocket-settings";
        const end = source === "pocket-settings" ? [source, sourceState].filter(Boolean).join("/")
            : replay ? "pocket-settings" : "pocket-first-pet";
        const steps = [replay ? "replay" : "welcome", "feeding", "interaction", "tray"];
        const stepRoutes = steps.map(step => ui.route(replay ? `tutorial/${step}/${end}` : step === "welcome" ? "tutorial" : `tutorial/${step}`));
        const finish = replay ? undefined : "finish";
        const scenes = [
            sprite(defaultPet, 136, 0, 8, "", true),
            object("bowl-50") + sprite(defaultPet, 115, 24),
            object("ball") + sprite(defaultPet, 115, 34) + object("hand"),
            `<div class="tray-menu pocket-tutorial-tray">
                ${trayHeader()}
                <p>${label(trayNetwork)}</p><p>${label("TraySettings")}</p><p>${label(trayExit)}</p></div>`
        ];
        return ui.frame("TutorialTitle", `
            <section class="stack tutorial-body">
                <section class="stack pocket-display pocket-tutorial-page" tabindex="0">
                    <figure class="tutorial-media">${scenes[page - 1]}</figure>
                    <h3${attrs({tabindex: -1, ...initialFocus})}>${label(`TutorialHeading${page}`)}</h3>
                    <p>${label(`TutorialBody${page}`)}</p>
                    <p class="muted">${label(`TutorialNote${page}`)}</p>
                    ${page === 3 ? `<p>${label("TutorialBond")}</p>` : ""}
                </section>
                <nav class="tutorial-nav" aria-label="${label("TutorialTitle")}">
                    ${arrow("left", "TutorialPrevious", {href: stepRoutes[page - 2], disabled: page === 1})}
                    ${page < 4 ? control("TutorialSkip", {href: end, className: "subtle", action: finish}) : ""}
                    ${page < 4 ? arrow("right", "TutorialNext", {href: stepRoutes[page]})
                        : control(replay ? "TutorialClose" : ["Приручить питомца", t("CreatePet")],
                            {href: end, className: "primary", action: finish})}
                </nav>
            </section>`, {width: 520, close: replay ? end : "pocket-scene", className: "pocket-tutorial creator-notice-host",
                titleAccessory: notifications({id: "tutorial-error", validation: state === "save-error" ? "PreferencesError" : null})});
    }, (state, root) => {
        if (state !== "save-error") return;
        const showError = bindNotifications(root, root.querySelector('[data-action="finish"]'), "tutorial-error");
        onAction(root, {finish: (_, event) => {
            event.preventDefault();
            showError("PreferencesError");
        }});
    });

    const bowlSprite = ["bowl-empty", "bowl-25", "bowl-50", "bowl-75", "bowl-full"];
    function petMenu(ui, mode, showLetter = demo.signedIn) {
        return `<div class="interaction pocket-menu">
            ${icon(object("ball"), "Play", {title: null, href: ui.route("scene/play"), action: "play", disabled: mode === "sleep" || mode === "busy"})}
            ${icon(object("hand"), "PetAction", {title: null, href: ui.route("scene/pet"), action: "pet", disabled: mode === "busy"})}
            ${showLetter ? icon("✉", "OnlineLetter", {title: null, href: ui.route("compose"), disabled: mode === "busy"}) : ""}
        </div>`;
    }

    const fullRewards = {
        "full-satiety": ["Полная сытость", "Full satiety"],
        "full-happiness": ["Полное счастье", "Full happiness"]
    };
    const gains = {satiety: 5, happiness: 6};
    const isMeal = state => state === "meal" || state === "full-satiety";

    function reward(kind) {
        const meal = isMeal(kind);
        const full = fullRewards[kind];
        const amount = meal ? gains.satiety : gains.happiness;
        const image = needIcon(meal ? "food" : "heart");
        return `<p class="reward pocket-reward" role="status">
            ${full ? image.repeat(3) : `${image}<span aria-hidden="true">+${amount}</span>`}
            <span class="pocket-visually-hidden">${full ? label(full) : label(meal ? "RewardSatiety" : "RewardHappiness", amount)}</span>
        </p>`;
    }

    function performAction(ui, action) {
        const stat = action === "meal" ? "satiety" : "happiness";
        demo.needs[stat] = Math.min(100, demo.needs[stat] + gains[stat]);
        const result = demo.needs[stat] === 100 ? `full-${stat}` : action;
        ui.go(`scene/${result}${result === "full-happiness" && action === "play" ? "/play" : ""}`);
    }

    function bindPetMenu(root, ui) {
        const interact = (target, event) => {
            event.preventDefault();
            performAction(ui, target.dataset.action);
        };
        onAction(root, {play: interact, pet: interact});
    }

    addScreen("scene", null, ["Рабочий стол", "Desktop scene"], {
        default: normal, hover: ["Меню питомца", "Pet actions"], sleep: ["Питомец спит", "Sleeping"],
        busy: ["Действие занято", "Action in progress"], play: ["Игра", "Play"], pet: ["Ласка", "Petting"],
        meal: ["Кормление", "Feeding"], ...fullRewards, guest: ["Гость с письмами", "Visiting pet"], exit: ["Выход", "Exit"]
    }, (result, previous, [action], ui) => {
        const state = result === "full-satiety" ? "meal" : result === "full-happiness" ? (action === "play" ? "play" : "pet") : result;
        const frame = {sleep: 30, busy: 24, play: 34, pet: 46, meal: 24, exit: 56}[state] ?? 0;
        const bowlName = t(["Миска", "Food bowl"]);
        const visitor = ["Письма от гостя", "Letters from the visitor"];
        const petName = h(demo.name);
        const hover = ["hover", "sleep", "busy"].includes(state);
        const locked = ["sleep", "busy", "meal", "exit", "guest"].includes(state);
        const hasReward = ["play", "pet", "meal"].includes(state);
        return `<section class="petty desktop-scene pocket-scene" style="--window-width:760px" aria-label="${label(["Рабочий стол", "Desktop scene"])}">
            <div class="desktop-floor">
                <div class="props">
                    ${button(object(bowlSprite[demo.bowl]), {action: "fill", "aria-label": bowlName, id: "food-bowl",
                        disabled: state === "busy" || state === "exit"})}
                    ${state === "play" ? object("ball", t(["Мяч", "Ball"])) : ""}
                    ${state === "pet" ? object("hand") : ""}
                    ${state === "meal" ? object("pour-2") : ""}
                </div>
                <div class="pet-anchor">
                    ${hover ? petMenu(ui, state) : hasReward ? reward(result)
                        : state === "default" ? `<div class="hover-actions">${petMenu(ui, state)}</div>` : ""}
                    ${locked ? sprite(demo.pet.image, 128, frame, 8, demo.name, frame === 0) : `<a class="pet-link" href="#${ui.route(hover ? "scene" : "scene/hover")}"
                        ${attrs(previous?.id === "pocket-compose" ? initialFocus : {})}
                        aria-label="${petName} · ${label(["Меню питомца", "Pet actions"])}">${sprite(demo.pet.image, 128, frame, 8, "", frame === 0)}</a>`}
                </div>
                ${state === "guest" ? `<a class="pet-link" href="#${ui.route("incoming")}"
                    ${attrs(previous?.id === "pocket-incoming" ? initialFocus : {})} aria-label="${label(visitor)}">${sprite(guestPet, 112, 8, 5)}</a>` : ""}
            </div>
            <div class="taskbar">
                ${state === "guest" ? control("OnlineBack", {href: ui.route("scene"), className: "pocket-guest-link"}) : ""}
                ${demo.signedIn && state !== "guest" && state !== "exit" && demo.incomingRead.size < 2
                    ? control(visitor, {href: ui.route("scene/guest"), className: "pocket-guest-link"}) : ""}
                ${button(trayIcon, {href: ui.route("tray"), title: ["Меню трея", "Tray menu"],
                    "aria-label": t(["Меню трея", "Tray menu"]),
                    ...(["pocket-tray", "pocket-settings"].includes(previous?.id) ? initialFocus : {})})}<time>18:42</time>
            </div>
        </section>`;
    }, (state, root, ui) => {
        bindPetMenu(root, ui);
        onAction(root, {fill: target => {
            if (demo.bowl > 0 && !isMeal(state)) {
                demo.bowl--;
                performAction(ui, "meal");
                return;
            }
            demo.bowl = Math.min(demo.bowl + 1, bowlSprite.length - 1);
            target.querySelector("img").src = `${spriteRoot}${bowlSprite[demo.bowl]}.png`;
            target.setAttribute("aria-label", `${t(["Миска", "Food bowl"])} · ${demo.bowl * 25}%`);
        }});
    });

    addScreen("interaction", "desktop", ["Меню питомца", "Pet actions"], {local: ["Локально", "Local"], online: ["С аккаунтом", "Signed in"],
        sleep: ["Во сне", "Asleep"], busy: ["Во время действия", "Busy"]},
    (state, _, __, ui) => `<section class="petty pet-anchor" style="--window-width:235px">${petMenu(ui, state,
        state === "online" || (state !== "local" && demo.signedIn))}${sprite(demo.pet.image, 126, state === "sleep" ? 30 : 0)}</section>`,
    (_, root, ui) => bindPetMenu(root, ui));

    addScreen("reward", "desktop", ["Награды за действия", "Action rewards"], {
        meal: ["Сытость", "Satiety"], mood: ["Настроение", "Happiness"], ...fullRewards
    }, state => `<section class="petty pet-anchor" style="--window-width:235px">${reward(state)}${sprite(demo.pet.image, 126, isMeal(state) ? 24 : 46)}</section>`);

    addScreen("tray", "desktop", ["Меню трея", "Tray menu"], {default: ["Обычное", "Release"], debug: ["Отладочное", "Debug"]}, (state, previous, _, ui) => `
        <section class="petty tray-menu pocket-window pocket-tray" aria-label="${label(["Меню трея", "Tray menu"])}">
            ${trayHeader()}
            ${control(trayNetwork, {href: ui.route(`${demo.signedIn ? "friends/default" : "account/login"}/pocket-tray/${state}`),
                ...(previous?.id !== "pocket-debug" ? initialFocus : {})})}
            ${control("TraySettings", {href: ui.route("settings")})}
            ${state === "debug" ? control("DebugMenu", {href: ui.route("debug"), ...(previous?.id === "pocket-debug" ? initialFocus : {})}) : ""}
            ${control(trayExit, {href: ui.route("scene/exit"), className: "tray-exit"})}
        </section>`, (_, root, ui) => {
        root.querySelector(".pocket-tray").addEventListener("keydown", event => {
            if (event.key === "Escape") ui.go("scene");
        });
    });

    const debugSections = [
        ["DebugCategoryGeneral", [["DebugTimeScale", 1, 0.1, 60]], ["DebugReset"]],
        ["DebugCategoryNeeds", [["DebugSatiety"], ["DebugHappiness"], ["DebugSatietyDecay", 0.6],
            ["DebugHappinessDecay", 0.5], ["DebugHungry", 35], ["DebugTired", 20], ["DebugRecovery", 45],
            ["DebugEatBiteSeconds", 1, 0.1, 10]], ["DebugFillBowl", "DebugEmptyBowl"]],
        ["DebugCategorySleep", [["DebugSleepChance", 30], ["DebugAwakeMinSeconds", 60, 1, 600], ["DebugAwakeMaxSeconds", 180, 1, 600],
            ["DebugSleepMinSeconds", 20, 1, 600], ["DebugSleepMaxSeconds", 40, 1, 600]], ["DebugSleep", "DebugWake"]],
        ["DebugCategoryMovement", [["DebugWanderMinSeconds", 3], ["DebugWanderMaxSeconds", 15], ["DebugRunChance", 20]], ["DebugWalk", "DebugRun"]],
        ["DebugCategoryInteraction", [["DebugPlaySeconds", 9], ["DebugPetSeconds", 4]], ["Play", "PetAction"]]
    ];
    const debugState = {load: "DebugLoadError", save: "DebugSaveError", unavailable: "DebugActionUnavailable", invalid: "DebugInvalidNumber"};
    const debugTitle = ["Petty - Debug", "Petty - Debug"];
    function diagnostics() {
        const stats = [
            [["Состояние", "State"], t("DebugStateIdle")],
            [["Анимация", "Animation"], t("DebugClipIdle")],
            [["Кадр/с", "FPS"], 6],
            ["DebugSatiety", demo.needs.satiety, "DebugSatiety"],
            ["DebugHappiness", demo.needs.happiness, "DebugHappiness"],
            [["Корм", "Food"], demo.bowl * 25, "food"],
            [["Область движения", "Walk area"], "0–1920", "area"],
            [["Пол", "Floor"], 1040]
        ];
        return `<dl class="diagnostics">${stats.map(([name, value, stat]) => `
            <div${attrs({"data-stat": stat})}><dt>${label(name)}</dt><dd>${h(value)}</dd></div>`).join("")}
        </dl>`;
    }

    addScreen("debug", "desktop", debugGroup, {default: normal, load: ["Ошибка загрузки", "Load error"],
        save: ["Ошибка сохранения", "Save error"], unavailable: ["Действие недоступно", "Action unavailable"], invalid: ["Ошибка ввода", "Invalid input"]}, (state, _, __, ui) => {
        return ui.frame(debugTitle, `<div class="stack pocket-debug">
            ${diagnostics()}
            <div class="stack pocket-scroll" tabindex="0" aria-label="${label(debugTitle)}">
            ${debugSections.map(([title, parameters, commands]) => `
                <details class="panel">
                    <summary><h3>${label(title)}${pixelIcon("arrow-right")}</h3></summary>
                    <div class="stack">
                        ${parameters.map(([key, value, min = 0, max = 100]) => `
                            <div class="debug-row" data-key="${key}">
                                <label for="${key}-number">${label(key)}</label>
                                ${input({id: `${key}-number`, type: "number", value, min, max, step: 0.1})}
                                ${input({id: `${key}-range`, type: "range", value, min, max, step: 0.1, "aria-label": t(key)})}
                            </div>`).join("")}
                        ${actions(...commands.map(key => control(key, {action: key})))}
                    </div>
                </details>`).join("")}
            </div>
        </div>`, {width: 492, close: ui.route("tray/debug"), className: "pocket-debug-window creator-notice-host",
            titleAccessory: speakerNotice(`<div role="alert"></div><div role="status"></div>`,
                {className: "pocket-settings-notice", hidden: true})});
    }, (state, root) => {
        const notice = root.querySelector(".creator-notice");
        const alert = notice.querySelector('[role="alert"]');
        const status = notice.querySelector('[role="status"]');
        let trigger;
        observeNotice(notice);

        function showNotice(key, origin) {
            trigger = origin;
            const error = Object.values(debugState).includes(key);
            const glyph = error ? '<span class="creator-notice-icon" aria-hidden="true"></span>'
                : `<span class="pocket-notice-success" aria-hidden="true">${pixelIcon("check")}</span>`;
            const message = key === "DebugSaveError" ? label(key, "dev-tuning.json") : label(key);
            (error ? status : alert).replaceChildren();
            (error ? alert : status).innerHTML = `<div class="creator-notice-row">${glyph}<p>${message}</p></div>`;
            notice.hidden = false;
            requestAnimationFrame(() => {
                if (notice.isConnected && !notice.hidden && notice.getBoundingClientRect().top < 0) {
                    notice.scrollIntoView({block: "nearest"});
                }
            });
        }

        function dismiss() {
            const focused = notice.contains(document.activeElement);
            notice.hidden = true;
            if (focused) (trigger ?? root.querySelector(".pocket-close")).focus({preventScroll: true});
        }

        notice.addEventListener("click", dismiss);
        root.querySelector(".pocket-debug-window").addEventListener("keydown", event => {
            if (event.key === "Escape" && !notice.hidden) dismiss();
        });
        if (debugState[state]) showNotice(debugState[state]);

        const needs = {DebugSatiety: "satiety", DebugHappiness: "happiness"};
        const rows = root.querySelectorAll(".debug-row");
        function updateNeed(key, value) {
            demo.needs[needs[key]] = value;
            root.querySelector(`[data-stat="${key}"] dd`).textContent = value;
        }
        rows.forEach(row => {
            const [number, range] = row.querySelectorAll("input");
            const key = row.dataset.key;
            const stat = needs[key];
            if (stat) number.defaultValue = range.defaultValue = demo.needs[stat];
            function apply(origin) {
                if (!number.validity.valid || !number.value) {
                    showNotice("DebugInvalidNumber", origin);
                    return;
                }
                range.value = number.value;
                if (stat) {
                    updateNeed(key, number.valueAsNumber);
                    showNotice("DebugNeedsUpdated", origin);
                } else {
                    const duration = key === "DebugPlaySeconds" || key === "DebugPetSeconds";
                    showNotice(duration ? "DebugTuningNextAction" : "DebugTuningApplied", origin);
                }
            }
            range.addEventListener("input", () => { number.value = range.value; apply(range); });
            number.addEventListener("input", () => apply(number));
        });
        function updateBowl(amount, target) {
            demo.bowl = amount;
            root.querySelector('[data-stat="food"] dd').textContent = amount * 25;
            showNotice("DebugBowlUpdated", target);
        }
        const handlers = Object.fromEntries(debugSections.flatMap(([, , commands]) => commands).map(key =>
            [key, target => showNotice(state === "unavailable" ? "DebugActionUnavailable" : "DebugActionStarted", target)]));
        Object.assign(handlers, {
            DebugReset: target => {
                for (const row of rows) {
                    const [number, range] = row.querySelectorAll("input");
                    number.value = range.value = number.defaultValue;
                    if (needs[row.dataset.key]) updateNeed(row.dataset.key, number.valueAsNumber);
                }
                showNotice("DebugTuningApplied", target);
            },
            DebugFillBowl: target => updateBowl(4, target),
            DebugEmptyBowl: target => updateBowl(0, target)
        });
        onAction(root, handlers);
    });


    const noticeStates = {
        start: ["Сбой запуска", "Startup error"], bootstrap: ["Ошибка параметров запуска", "Launch configuration error"],
        assets: ["Отсутствуют спрайты", "Missing assets"], unsupported: ["Версия сохранения", "Unsupported save"],
        recovery: ["Восстановление облика", "Appearance recovery"],
        fatal: ["Критическая ошибка", "Fatal error"], "no-sprites": ["Нет доступных обликов", "No available appearances"]
    };
    addScreen("system", "system", ["Системные сообщения", "System messages"], noticeStates, (state, _, __, ui) => {
        const errorKeys = {start: "StartError", assets: "AssetsMissing", unsupported: "StateUnsupported", recovery: "SavedAppearanceRecovery",
            fatal: "FatalError", "no-sprites": "NoSprites"};
        const bootstrap = ["Не удалось запустить Petty. Проверьте параметры запуска и доступ к папке данных.",
            "Petty could not start. Check its launch arguments and access to the data folder."];
        const close = ui.route("tutorial");
        const error = state !== "recovery";
        const detail = state === "bootstrap" ? "\n\nAccess denied."
            : error ? `\n\n${label("LogPath")}\nC:\\Users\\Demo\\AppData\\Local\\Petty\\petty.log` : "";
        const cancel = control(state === "recovery" ? ["Нет", "No"] : "OK", {href: close, autofocus: true, ...initialFocus});
        return `<dialog class="petty pocket-window pocket-dialog pocket-flow stack" aria-labelledby="system-heading" style="--window-width:460px">
            <h2 id="system-heading">${label("Petty")}</h2>
            <div class="pocket-display pocket-body native-message"><p>${label(errorKeys[state] ?? bootstrap, demo.pet.character)}${detail}</p></div>
            ${actions(cancel, state === "recovery" ? control(["Да", "Yes"], {
                href: "pocket-creator/replace/recovery", className: "danger", action: "recover"}) : "")}
        </dialog>`;
    }, (_, root) => {
        onAction(root, {recover: () => resetCreator(data.variants.find(item => item.image.endsWith(defaultPet)))});
        const dialog = root.querySelector("dialog");
        dialog.addEventListener("cancel", event => {
            event.preventDefault();
            dialog.querySelector("[autofocus]").click();
        });
        dialog.addEventListener("keydown", event => {
            if (event.key === "Escape") dialog.querySelector("[autofocus]").click();
        });
        // A non-modal preview keeps the state selector operable.
        dialog.show();
    });
})();
