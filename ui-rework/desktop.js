"use strict";

(() => {
    const {add, data, demo, t, h, label, attrs, control, button, icon, field, input, option, actions, status,
        feedback, sprite, spriteRoot, defaultPet, guestPet, object, windowFrame, go, render, onAction, locale,
        bondStates, settingsBond} = catalog;
    const normal = ["Обычное", "Default"];
    const debugGroup = ["Панель разработчика (Debug)", "Developer panel (Debug)"];
    const nameStatuses = {renamed: "NameSaved", invalid: "NameInvalid", save: "PetSaveError"};
    const programErrors = {preferences: "PreferencesError", autostart: "AutostartError"};
    const settingsStates = {default: normal, ...bondStates, renamed: ["Имя сохранено", "Name saved"],
        invalid: ["Ошибка имени", "Invalid name"], save: ["Ошибка сохранения", "Save error"],
        preferences: ["Ошибка настроек", "Preferences error"], autostart: ["Ошибка автозапуска", "Autostart error"]};
    const settingsRoute = state => Object.hasOwn(settingsStates, state) && state !== "default" ? `settings/${state}` : "settings";
    const {speciesName, nameValid, resetCreator} = petCreator;
    let renameDraft;

    const tutorialPages = {welcome: 1, feeding: 2, interaction: 3, tray: 4, replay: 1, "save-error": 4};
    add("tutorial", "onboarding", "TutorialTitle", {
        welcome: ["Знакомство", "Welcome"], feeding: ["Кормление", "Feeding"], interaction: ["Взаимодействия", "Interaction"],
        tray: ["Трей", "Tray"], replay: ["Повторный просмотр", "Replay"], "save-error": ["Ошибка сохранения", "Save error"]
    }, (state, _, [source, sourceState]) => {
        const page = tutorialPages[state];
        const replay = state === "replay" || source === "settings" || source === "pocket-settings";
        const end = source === "pocket-settings" ? [source, sourceState].filter(Boolean).join("/")
            : replay ? settingsRoute(sourceState) : "creator";
        const steps = [replay ? "replay" : "welcome", "feeding", "interaction", "tray"];
        const stepRoutes = steps.map(step => replay ? `tutorial/${step}/${end}` : step === "welcome" ? "tutorial" : `tutorial/${step}`);
        const finish = replay ? undefined : "finish";
        const scenes = [
            sprite(defaultPet, 136, 0, 8, "", true),
            object("bowl-50") + sprite(defaultPet, 115, 24),
            object("ball") + sprite(defaultPet, 115, 34) + object("hand"),
            `<div class="tray-menu"><span>Petty</span><p>${label("TraySettings")}</p><p>${label("TrayExit")}</p></div>`
        ];
        return windowFrame("TutorialTitle", `
            <section class="stack tutorial-body">
                <div class="inline-title"><h2>${label("TutorialTitle")}</h2><span class="muted">${page} / 4</span></div>
                <section class="stack">
                    <figure class="tutorial-media">${scenes[page - 1]}</figure>
                    <h3>${label(`TutorialHeading${page}`)}</h3>
                    <p>${label(`TutorialBody${page}`)}</p>
                    <p class="muted">${label(`TutorialNote${page}`)}</p>
                    ${page === 3 ? `<p>${label("TutorialBond")}</p>` : ""}
                </section>
                <div class="stack-tight">
                    ${state === "save-error" ? status("PreferencesError") : ""}
                    <nav class="tutorial-nav" aria-label="${label("TutorialTitle")}">
                        ${icon("←", "TutorialPrevious", {href: stepRoutes[page - 2], disabled: page === 1})}
                        ${page < 4 ? control("TutorialSkip", {href: end, className: "subtle", action: finish}) : ""}
                        <div class="actions">
                            ${
                            page < 4 ? icon("→", "TutorialNext", {href: stepRoutes[page]})
                                : control(replay ? "TutorialClose" : "CreatePet", {href: end, className: "primary", action: finish})}
                        </div>
                    </nav>
                </div>
            </section>`, {width: 520, close: replay ? end : "overview"});
    }, (_, root) => {
        onAction(root, {finish: () => resetCreator(data.variants.find(item => item.image.endsWith(defaultPet)))});
    });

    const creatorStates = {first: ["Первый питомец", "First pet"], replace: ["Замена", "Replacement"],
        corrupt: ["Повреждённое сохранение", "Damaged save"], invalid: ["Ошибка имени", "Invalid name"],
        "asset-error": ["Ошибка облика", "Appearance error"], "save-error": ["Ошибка сохранения", "Save error"],
        "no-assets": ["Нет спрайтов", "No sprites"]};
    add("creator", "onboarding", "NewPetTitle", creatorStates, (state, _, [sourceState]) =>
        petCreator.originalForm(state, false, settingsRoute(sourceState)) + (state === "first" ? `<a class="study-entry" href="#creator-studies">
            ${label(["Сравнить варианты первого питомца", "Compare first-pet concepts"])} <span aria-hidden="true">→</span></a>` : ""),
    petCreator.bindOriginal);

    add("settings", "desktop", "SettingsTitle", settingsStates, (state, previous) => {
        const {canRename, description} = settingsBond(state);
        const source = state === "default" ? "" : `/default/${state}`;
        const sameState = previous?.id === "settings" && previous.state === state;
        const returningFromTutorial = previous?.id === "tutorial" && previous.context[0] === "settings"
            && (previous.context[1] ?? "default") === state;
        const returningFromChild = ["licenses", "replace", "creator"].includes(previous?.id)
            && (previous.context[0] ?? "default") === state;
        if (renameDraft?.state !== state || (!sameState && !returningFromTutorial && !returningFromChild)) {
            renameDraft = {state, name: state === "invalid" ? "" : demo.name, status: nameStatuses[state]};
        }
        const nameStatus = renameDraft.status;
        return windowFrame("SettingsTitle", `
            <section class="stack">
                <div class="inline-title"><h2>${label("SettingsTitle")}</h2>${icon("ⓘ", "Licenses", {href: `licenses${source}`, className: "subtle"})}</div>
                <div class="panel stack">
                    <div class="inline-title"><h3>${label("PetSettings")}</h3>${control("TutorialOpen", {href: `tutorial/replay/${settingsRoute(state)}`})}</div>
                    <div class="stack-tight">
                        ${field("PetName", input({id: "pet-name", value: renameDraft.name,
                            maxlength: 24, autocomplete: "off", readonly: !canRename,
                            "aria-describedby": canRename ? "pet-status" : "rename-locked", "aria-invalid": nameStatus === "NameInvalid" ? "true" : null}))}
                        <p id="pet-status" role="status" class="${nameStatus === "NameSaved" ? "muted" : "error"}">${nameStatus ? label(nameStatus) : ""}</p>
                    </div>
                    <div class="stack-tight muted">
                        <p>${label("AppearanceFormat", t(speciesName(demo.pet.speciesId)), t(`Breed-${demo.pet.breedId}`))}</p>
                        <p>${h(description)}</p>
                        ${canRename ? "" : `<p id="rename-locked">${label("RenameLocked")}</p>`}
                    </div>
                </div>
                <div class="panel stack">
                    <h3>${label("ProgramSettings")}</h3>
                    ${field("Language", `<select id="app-language">${[["system", t("LanguageSystem")], ["ru", "Русский"], ["en", "English"]]
                        .map(([value, name]) => option(value, name, value === demo.language)).join("")}</select>`)}
                    <label>${input({id: "autostart", type: "checkbox", checked: demo.autostart})} ${label("Autostart")}</label>
                    ${programErrors[state] ? status(programErrors[state]) : ""}
                    <div>${control("OnlineAccountAndFriends", {href: demo.signedIn ? "friends" : "account"})}</div>
                </div>
                ${actions(control("CreateNew", {href: `replace${source}`, action: "leave-settings"}),
                    control("Close", {href: "scene", action: "leave-settings"}))}
            </section>`, {width: 460, close: "scene", className: "settings-window"});
    }, (state, root) => {
        const name = root.querySelector("#pet-name");
        const output = root.querySelector("#pet-status");
        name.addEventListener("keydown", event => { if (event.key === "Enter") name.blur(); });
        function saveName() {
            if (name.readOnly) return true;
            const valid = nameValid(name.value);
            if (valid && name.value.trim() === demo.name) return true;
            const saved = valid && state !== "save";
            renameDraft.status = !valid ? "NameInvalid" : saved ? "NameSaved" : "PetSaveError";
            output.className = saved ? "muted" : "error";
            output.textContent = t(renameDraft.status);
            if (valid) name.removeAttribute("aria-invalid");
            else name.setAttribute("aria-invalid", "true");
            if (saved) {
                demo.name = name.value.trim();
                name.value = demo.name;
            }
            renameDraft.name = name.value;
            return saved;
        }
        name.addEventListener("change", saveName);
        name.addEventListener("input", () => {
            if (name.readOnly) return;
            renameDraft.name = name.value;
            renameDraft.status = null;
            name.removeAttribute("aria-invalid");
            output.textContent = "";
        });
        function finishNameEdit(event) {
            if (nameValid(name.value) && name.value.trim() !== demo.name && !saveName()) {
                event.preventDefault();
                name.focus();
            }
        }
        root.querySelector(".titlebar a").addEventListener("click", finishNameEdit);
        onAction(root, {"leave-settings": (_, event) => finishNameEdit(event)});
        root.querySelector("#app-language").addEventListener("change", event => {
            const language = event.target;
            if (state === "preferences") {
                language.value = demo.language;
                return;
            }
            demo.language = language.value;
            locale.value = demo.language === "system" ? "ru" : demo.language;
            render({focusId: language.id});
        });
        root.querySelector("#autostart").addEventListener("change", event => {
            if (state === "autostart") {
                event.target.checked = demo.autostart;
                return;
            }
            demo.autostart = event.target.checked;
        });
    });

    add("replace", "desktop", "ConfirmReplace", {default: normal}, (_, __, [sourceState]) => windowFrame("ConfirmReplace", `
        <div class="stack">
            <h2>${label("ConfirmReplace")}</h2>
            <p>${label("ConfirmNew")}</p>
            ${actions(control("Cancel", {href: settingsRoute(sourceState)}),
                control("ConfirmReplace", {href: sourceState ? `creator/replace/${sourceState}` : "creator/replace",
                    className: "primary", action: "replace"}))}
        </div>`, {width: 380, close: settingsRoute(sourceState)}), (_, root) => onAction(root, {replace: () => resetCreator(demo.pet)}));

    add("licenses", "desktop", "Licenses", {default: normal}, (_, __, [sourceState]) => windowFrame("Licenses",
        `<pre class="license-text" tabindex="0">${h(data.licenses)}</pre>`, {width: 700, close: settingsRoute(sourceState)}));

    const bowlSprite = ["bowl-empty", "bowl-25", "bowl-50", "bowl-75", "bowl-full"];
    const trayIcon = `<img src="${spriteRoot}tray-cat.png" alt="">`;
    function petMenu(mode, showLetter = demo.signedIn) {
        return `<div class="interaction">
            ${icon("⚽︎", "Play", {href: "scene/play", disabled: mode === "sleep" || mode === "busy"})}
            ${icon("✋︎", "PetAction", {href: "scene/pet", disabled: mode === "busy"})}
            ${showLetter ? icon("✉", "OnlineLetter", {href: "compose", disabled: mode === "busy"}) : ""}
        </div>`;
    }

    function reward(kind) {
        return `<p class="reward" role="status">${label(kind === "meal" ? "RewardSatiety" : "RewardHappiness", kind === "meal" ? 5 : 6)}</p>`;
    }

    add("scene", null, ["Рабочий стол", "Desktop scene"], {
        default: normal, hover: ["Меню питомца", "Pet actions"], sleep: ["Питомец спит", "Sleeping"],
        busy: ["Действие занято", "Action in progress"], play: ["Игра", "Play"], pet: ["Ласка", "Petting"],
        meal: ["Кормление", "Feeding"], guest: ["Гость с письмами", "Visiting pet"], exit: ["Выход", "Exit"]
    }, state => {
        const frame = {sleep: 30, busy: 24, play: 34, pet: 46, meal: 24, exit: 56}[state] ?? 0;
        const bowlName = t(["Миска", "Food bowl"]);
        const visitor = ["Письма от гостя", "Letters from the visitor"];
        const petName = h(demo.name);
        const hover = ["hover", "sleep", "busy"].includes(state);
        const hasReward = ["play", "pet", "meal"].includes(state);
        return `<section class="petty desktop-scene" style="--window-width:760px" aria-label="${label(["Рабочий стол", "Desktop scene"])}">
            <div class="desktop-floor">
                <div class="props">
                    ${button(object(bowlSprite[demo.bowl]), {action: "fill", "aria-label": bowlName, id: "food-bowl", disabled: state === "busy"})}
                    ${state === "play" ? object("ball", t(["Мяч", "Ball"])) : ""}
                    ${state === "pet" ? object("hand") : ""}
                    ${state === "meal" ? object("pour-2") : ""}
                </div>
                <div class="pet-anchor">
                    ${hover ? petMenu(state) : hasReward ? reward(state)
                        : state === "default" ? `<div class="hover-actions">${petMenu(state)}</div>` : ""}
                    <a class="pet-link" href="#${hover ? "scene" : "scene/hover"}" aria-label="${petName} · ${label(["Меню питомца", "Pet actions"])}">${sprite(demo.pet.image, 128, frame, 8, "", frame === 0)}</a>
                </div>
                ${state === "guest" ? `<a class="pet-link" href="#incoming" aria-label="${label(visitor)}">${sprite(guestPet, 112, 8, 5)}</a>` : ""}
            </div>
            <div class="taskbar">${button(trayIcon, {href: "tray", title: ["Меню трея", "Tray menu"], "aria-label": t(["Меню трея", "Tray menu"])})}<time>18:42</time></div>
        </section>`;
    }, (_, root) => onAction(root, {fill: target => {
        demo.bowl = Math.min(demo.bowl + 1, bowlSprite.length - 1);
        target.querySelector("img").src = `${spriteRoot}${bowlSprite[demo.bowl]}.png`;
        target.setAttribute("aria-label", `${t(["Миска", "Food bowl"])} · ${demo.bowl * 25}%`);
    }}));

    add("interaction", "desktop", ["Меню питомца", "Pet actions"], {local: ["Локально", "Local"], online: ["С аккаунтом", "Signed in"],
        sleep: ["Во сне", "Asleep"], busy: ["Во время действия", "Busy"]},
    state => `<section class="petty pet-anchor" style="--window-width:235px">${petMenu(state, state === "online")}${sprite(demo.pet.image, 126, state === "sleep" ? 30 : 0)}</section>`);

    add("reward", "desktop", ["Награды за действия", "Action rewards"], {meal: ["Сытость", "Satiety"], mood: ["Настроение", "Happiness"]},
    state => `<section class="petty pet-anchor" style="--window-width:235px">${reward(state)}${sprite(demo.pet.image, 126, state === "meal" ? 24 : 46)}</section>`);

    add("tray", "desktop", ["Меню трея", "Tray menu"], {default: ["Обычное", "Release"], debug: ["Отладочное", "Debug"]}, state => `
        <section class="petty tray-menu" aria-label="${label(["Меню трея", "Tray menu"])}">
            <p class="tray-title">Petty</p>
            ${control("OnlineAccountAndFriends", {href: demo.signedIn ? "friends" : "account"})}
            ${control("TraySettings", {href: "settings"})}
            ${state === "debug" ? control("DebugMenu", {href: "debug"}) : ""}
            ${control("TrayExit", {href: "scene/exit", className: "tray-exit"})}
        </section>`);

    const debugSections = [
        ["DebugCategoryGeneral", [["DebugTimeScale", 1, 0.1, 60]], ["DebugReset"]],
        ["DebugCategoryNeeds", [["DebugSatiety", 84], ["DebugHappiness", 72], ["DebugSatietyDecay", 0.6],
            ["DebugHappinessDecay", 0.5], ["DebugHungry", 35], ["DebugTired", 20], ["DebugRecovery", 45],
            ["DebugEatBiteSeconds", 1, 0.1, 10]], ["DebugFillBowl", "DebugEmptyBowl"]],
        ["DebugCategorySleep", [["DebugSleepChance", 30], ["DebugAwakeMinSeconds", 60, 1, 600], ["DebugAwakeMaxSeconds", 180, 1, 600],
            ["DebugSleepMinSeconds", 20, 1, 600], ["DebugSleepMaxSeconds", 40, 1, 600]], ["DebugSleep", "DebugWake"]],
        ["DebugCategoryMovement", [["DebugWanderMinSeconds", 3], ["DebugWanderMaxSeconds", 15], ["DebugRunChance", 20]], ["DebugWalk", "DebugRun"]],
        ["DebugCategoryInteraction", [["DebugPlaySeconds", 9], ["DebugPetSeconds", 4]], ["Play", "PetAction"]]
    ];
    const debugState = {load: "DebugLoadError", save: "DebugSaveError", unavailable: "DebugActionUnavailable", invalid: "DebugInvalidNumber"};
    add("debug", "desktop", debugGroup, {default: normal, load: ["Ошибка загрузки", "Load error"],
        save: ["Ошибка сохранения", "Save error"], unavailable: ["Действие недоступно", "Action unavailable"], invalid: ["Ошибка ввода", "Invalid input"]}, state => {
        const diagnostics = label("DebugDiagnostics", t("DebugStateIdle"), t("DebugClipIdle"), 6, 84, 72, 25, 0, 1920, 1040, "\n");
        return windowFrame("DebugTitle", `<div class="stack">
            <p class="diagnostics">${diagnostics}</p>
            ${state === "save" ? `<p data-status class="error" role="status">${label("DebugSaveError", "dev-tuning.json")}</p>` : status(debugState[state])}
            ${debugSections.map(([title, parameters, commands]) => `
                <section class="panel stack">
                    <h3>${label(title)}</h3>
                    ${parameters.map(([key, value, min = 0, max = 100]) => `
                        <div class="debug-row">
                            <label for="${key}-number">${label(key)}</label>
                            ${input({id: `${key}-number`, type: "number", value, min, max, step: 0.1})}
                            ${input({id: `${key}-range`, type: "range", value, min, max, step: 0.1, "aria-label": t(key)})}
                        </div>`).join("")}
                    ${actions(...commands.map(key => control(key, {action: key})))}
                    ${title === "DebugCategoryInteraction" ? `<p class="muted">${label("DebugTuningNextAction")}</p>` : ""}
                </section>`).join("")}
        </div>`, {width: 410, close: "tray/debug", className: "debug-window"});
    }, (_, root) => {
        root.querySelectorAll(".debug-row").forEach(row => {
            const [number, range] = row.querySelectorAll("input");
            range.addEventListener("input", () => { number.value = range.value; feedback("DebugTuningApplied", "muted"); });
            number.addEventListener("input", () => {
                if (!number.value || !number.validity.valid) {
                    feedback("DebugInvalidNumber");
                    return;
                }
                range.value = number.value;
                feedback("DebugTuningApplied", "muted");
            });
        });
        const handlers = Object.fromEntries(debugSections.flatMap(([, , commands]) => commands).map(key =>
            [key, () => feedback("DebugActionStarted", "muted")]));
        Object.assign(handlers, {DebugReset: () => render(), DebugFillBowl: () => {
            demo.bowl = 4;
            feedback("DebugBowlUpdated", "muted");
        }, DebugEmptyBowl: () => {
            demo.bowl = 0;
            feedback("DebugBowlUpdated", "muted");
        }});
        onAction(root, handlers);
    });

    const noticeStates = {
        start: ["Сбой запуска", "Startup error"], bootstrap: ["Ошибка параметров запуска", "Launch configuration error"],
        assets: ["Отсутствуют спрайты", "Missing assets"], unsupported: ["Версия сохранения", "Unsupported save"],
        recovery: ["Восстановление облика", "Appearance recovery"], offline: ["Онлайн не настроен", "Online unavailable"],
        fatal: ["Критическая ошибка", "Fatal error"], "no-sprites": ["Нет доступных обликов", "No available appearances"]
    };
    add("system", "system", ["Системные сообщения", "System messages"], noticeStates, state => {
        const errorKeys = {start: "StartError", assets: "AssetsMissing", unsupported: "StateUnsupported", recovery: "SavedAppearanceRecovery",
            offline: "OnlineNotConfigured", fatal: "FatalError", "no-sprites": "NoSprites"};
        const bootstrap = ["Не удалось запустить Petty. Проверьте параметры запуска и доступ к папке данных.",
            "Petty could not start. Check its launch arguments and access to the data folder."];
        const close = state === "offline" ? "settings" : "overview";
        const error = !["recovery", "offline"].includes(state);
        const detail = state === "bootstrap" ? "\n\nAccess denied."
            : error ? `\n\n${label("LogPath")}\nC:\\Users\\Demo\\AppData\\Local\\Petty\\petty.log` : "";
        return windowFrame(state === "offline" ? "OnlineAccount" : "Petty", `
            <div class="stack">
                <div class="native-message">${error ? '<b aria-hidden="true">×</b>' : ""}
                    <p>${label(errorKeys[state] ?? bootstrap, demo.pet.character)}${detail}</p>
                </div>
                ${state === "recovery" ? actions(control(["Да", "Yes"], {href: "creator/replace", action: "recover"}),
                    control(["Нет", "No"], {href: close})) : actions(control("OK", {href: close}))}
            </div>`, {width: 445, close, className: "native-window"});
    }, (_, root) => onAction(root, {recover: () => resetCreator(data.variants.find(item => item.image.endsWith(defaultPet)))}));
})();
