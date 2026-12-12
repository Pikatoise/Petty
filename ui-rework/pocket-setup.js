"use strict";

(() => {
    const {add, data, demo, t, h, label, control, icon, pixelIcon, field, input, option, actions, onAction,
        sprite, defaultPet, go, render, locale, bondStates, bondThresholds, settingsBond} = catalog;
    const {creator, speciesName, resetCreator, nameValid, speakerNotice, observeNotice} = petCreator;
    const settings = "pocket-settings";
    const firstPet = "pocket-first-pet";
    const confirmation = "pocket-replace";
    const replacement = "pocket-creator";
    const licenses = "pocket-licenses";
    const normal = ["Обычное", "Default"];
    const presentation = {edition: ["Макет Pocket", "Pocket preview"]};
    const settingsStates = {
        default: normal, ...bondStates, renamed: ["Имя сохранено", "Name saved"], invalid: ["Ошибка имени", "Invalid name"],
        save: ["Ошибка сохранения", "Save error"], preferences: ["Ошибка настроек", "Preferences error"],
        autostart: ["Ошибка автозапуска", "Autostart error"]
    };
    const creatorStates = {
        replace: ["Замена", "Replacement"], invalid: settingsStates.invalid,
        "save-error": settingsStates.save, "asset-error": ["Ошибка облика", "Appearance error"],
        corrupt: ["Повреждённое сохранение", "Damaged save"], "no-assets": ["Нет спрайтов", "No sprites"]
    };
    const renameStatuses = {renamed: "NameSaved", invalid: "NameInvalid", save: "PetSaveError"};
    const programErrors = {preferences: "PreferencesError", autostart: "AutostartError"};
    const preferencesSaved = ["Настройки сохранены.", "Settings saved."];
    const noticeErrors = new Set(["NameInvalid", "PetSaveError", ...Object.values(programErrors)]);
    const bondFeatures = [
        [bondThresholds.play, ["Питомец может сам позвать играть.", "Your pet can invite you to play."]],
        [bondThresholds.greeting, ["Питомец может поздороваться один раз за запуск.", "Your pet can greet you once per session."]],
        [bondThresholds.rename, ["Можно изменить имя питомца.", "You can rename your pet."]]
    ];
    const settingsRoute = state => Object.hasOwn(settingsStates, state) && state !== "default" ? `${settings}/${state}` : settings;
    const initialFocus = {"data-initial-focus": true};
    const tabs = {pet: ["Питомец", "Pet"], app: ["Приложение", "App"]};
    let activeTab = "pet";
    let renameDraft;
    let appDraft;
    let currentNotice;
    const closeControl = (href, options) => icon(pixelIcon("close-circle"), "Close", {href, className: "pocket-close", ...options});

    function noticeContent(key, points) {
        if (!key) return "";
        if (key === "bond") {
            return `<ul class="pocket-bond-levels" aria-label="${label(["Уровни привязанности", "Bond levels"])}">
                ${bondFeatures.map(([threshold, feature]) => {
                    const unlocked = points >= threshold;
                    const status = unlocked ? ["Доступно", "Unlocked"] : ["Недоступно", "Locked"];
                    return `<li class="creator-notice-row">
                        <span class="${unlocked ? "pocket-notice-success" : "pocket-notice-locked"}">${pixelIcon(unlocked ? "check" : "cross")}</span>
                        <p><span class="pocket-visually-hidden">${label(status)}. </span>${threshold} — ${label(feature)}</p>
                    </li>`;
                }).join("")}</ul>`;
        }
        const glyph = key === "NameSaved" || key === preferencesSaved ? `<span class="pocket-notice-success">${pixelIcon("check")}</span>`
            : `<span class="creator-notice-icon${noticeErrors.has(key) ? "" : " is-warning"}" aria-hidden="true"></span>`;
        return `<div class="creator-notice-row">${glyph}<p>${label(key)}</p></div>`;
    }

    function settingsView(state, previous, {name = demo.name, status: nameStatus} = {}, tab = "pet", notice) {
        const {canRename, points, maximum} = settingsBond(state);
        const count = `${points}/${maximum}`;
        const key = notice?.key;
        const failure = noticeErrors.has(key);
        const content = noticeContent(key, points);
        const source = state === "default" ? "" : `/default/${state}`;
        return `<section class="petty pocket-window pocket-settings-window creator-notice-host stack" aria-label="Petty">
            <header class="pocket-heading">
                <h2>Petty</h2>
                <div class="pocket-heading-actions">
                    ${speakerNotice(`<div id="pocket-settings-alert" role="alert">${failure ? content : ""}</div>
                        <div id="pocket-settings-status" role="status">${failure ? "" : content}</div>`,
                        {id: "pocket-settings-notice", className: "pocket-settings-notice", hidden: !key})}
                    ${closeControl("pocket-scene", {action: "leave-settings"})}
                </div>
            </header>
            <div class="pocket-tabs" role="tablist" aria-label="${label("SettingsTitle")}">
                ${Object.entries(tabs).map(([id, title]) => control(title, {role: "tab", id: `pocket-tab-${id}`,
                    "aria-controls": `pocket-panel-${id}`, "aria-selected": String(tab === id), tabindex: tab === id ? 0 : -1})).join("")}
            </div>
            <section class="stack" id="pocket-panel-pet" role="tabpanel" aria-labelledby="pocket-tab-pet"${tab === "pet" ? "" : " inert"}>
                <div class="pocket-display pocket-profile">
                    <div class="study-scene pocket-profile-landscape" aria-hidden="true">${pocketCreator.scenery}</div>
                    ${sprite(demo.pet.image, 176, 0, 8, "", true)}
                    <div class="stack-tight pocket-profile-text">
                        <p class="pocket-pet-name" id="pocket-pet-name">${h(demo.name)}</p>
                        <p>${label(speciesName(demo.pet.speciesId))}</p>
                        <p>${label(`Breed-${demo.pet.breedId}`)}</p>
                        <button class="pocket-bond" type="button" id="pocket-bond" aria-controls="pocket-settings-notice"
                            aria-expanded="${key === "bond"}" aria-label="${label(["Привязанность {0}. Уровни", "Bond {0}. Show levels"], count)}">
                            ${count} ${pixelIcon("heart")}
                        </button>
                    </div>
                </div>
                <form class="stack-tight" id="pocket-rename">
                    <div class="pocket-rename">
                        ${field("PetName", input({id: "pet-name", value: name,
                            maxlength: 24, autocomplete: "off", readonly: !canRename,
                            "aria-describedby": canRename ? null : "pocket-rename-availability",
                            "aria-invalid": nameStatus === "NameInvalid" ? "true" : null}))}
                        ${control("Save", {type: "submit", className: "primary", disabled: !canRename})}
                    </div>
                    ${canRename ? "" : `<span class="pocket-visually-hidden" id="pocket-rename-availability">${label("RenameLocked")}</span>`}
                </form>
                <div class="pocket-pet-actions">
                    ${control("TutorialOpen", {href: `pocket-tutorial/replay/${settingsRoute(state)}`,
                        ...(tab === "pet" && previous?.id === "pocket-tutorial" && previous.context[0] === settings ? initialFocus : {})})}
                    ${control("CreateNew", {href: confirmation + source, className: "subtle", action: "leave-settings",
                        ...(tab === "pet" && (previous?.id === confirmation || previous?.id === replacement) ? initialFocus : {})})}
                </div>
            </section>
            <section class="stack" id="pocket-panel-app" role="tabpanel" aria-labelledby="pocket-tab-app"${tab === "app" ? "" : " inert"}>
                ${field("Language", `<select id="app-language">${[
                    ["system", t("LanguageSystem")], ["ru", "Русский"], ["en", "English"]
                ].map(([value, name]) => option(value, name, value === demo.language)).join("")}</select>`)}
                <label class="pocket-check">${input({id: "autostart", type: "checkbox", checked: demo.autostart})} ${label("Autostart")}</label>
                ${control("Save", {id: "save-app", className: "primary", disabled: true})}
                ${icon(pixelIcon("copyright"), "Licenses", {href: licenses + source, className: "pocket-copyright",
                    ...(tab === "app" && previous?.id === licenses ? initialFocus : {})})}
            </section>
        </section>`;
    }

    function bindSettings(state, root) {
        const settingsWindow = root.querySelector(".pocket-settings-window");
        const notice = root.querySelector("#pocket-settings-notice");
        const alert = root.querySelector("#pocket-settings-alert");
        const status = root.querySelector("#pocket-settings-status");
        const bond = root.querySelector("#pocket-bond");
        const name = root.querySelector("#pet-name");
        const language = root.querySelector("#app-language");
        const autostart = root.querySelector("#autostart");
        const {points} = settingsBond(state);
        let restoringFocus = false;
        observeNotice(notice);

        function showNotice(key, origin) {
            currentNotice = key ? {key, origin: origin.id} : null;
            notice.hidden = !key;
            const output = noticeErrors.has(key) ? alert : status;
            (output === alert ? status : alert).replaceChildren();
            output.innerHTML = noticeContent(key, points);
            bond.setAttribute("aria-expanded", String(key === "bond"));
            if (key) {
                requestAnimationFrame(() => requestAnimationFrame(() => {
                    if (notice.isConnected && !notice.hidden && notice.getBoundingClientRect().top < 0) {
                        notice.scrollIntoView({block: "nearest"});
                    }
                }));
            }
        }

        function dismissNotice() {
            const trigger = document.getElementById(currentNotice?.origin);
            const focused = notice.contains(document.activeElement);
            showNotice(null);
            if (focused) {
                restoringFocus = true;
                const target = trigger?.closest("[inert]") ? root.querySelector('[role="tab"][aria-selected=true]') : trigger;
                target?.focus({preventScroll: true});
                restoringFocus = false;
            }
        }

        notice.addEventListener("click", dismissNotice);
        settingsWindow.addEventListener("keydown", event => {
            if (event.key === "Escape" && !notice.hidden) {
                event.preventDefault();
                dismissNotice();
            }
        });
        bond.addEventListener("click", () => showNotice("bond", bond));
        if (name.readOnly) {
            const explain = () => { if (!restoringFocus && currentNotice?.key !== "RenameLocked") showNotice("RenameLocked", name); };
            name.addEventListener("focus", explain);
            name.addEventListener("click", explain);
        }

        const tabButtons = [...root.querySelectorAll('[role="tab"]')];
        function selectTab(selected) {
            activeTab = selected.id === "pocket-tab-pet" ? "pet" : "app";
            for (const tab of tabButtons) {
                const current = tab === selected;
                tab.setAttribute("aria-selected", String(current));
                tab.tabIndex = current ? 0 : -1;
                root.querySelector(`#${tab.getAttribute("aria-controls")}`).inert = !current;
            }
            selected.focus();
        }
        tabButtons.forEach((tab, index) => {
            tab.addEventListener("click", () => selectTab(tab));
            tab.addEventListener("keydown", event => {
                const destinations = {ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1};
                if (!Object.hasOwn(destinations, event.key)) return;
                event.preventDefault();
                selectTab(tabButtons[destinations[event.key]]);
            });
        });
        function saveName() {
            if (name.readOnly) return true;
            const valid = nameValid(name.value);
            if (valid && name.value.trim() === demo.name) return true;
            const saved = valid && state !== "save";
            if (!valid) {
                name.setAttribute("aria-invalid", "true");
                name.focus();
            }
            if (saved) {
                demo.name = name.value.trim();
                name.value = demo.name;
                root.querySelector("#pocket-pet-name").textContent = demo.name;
            }
            renameDraft.name = name.value;
            renameDraft.status = !valid ? "NameInvalid" : saved ? "NameSaved" : "PetSaveError";
            showNotice(renameDraft.status, name);
            return saved;
        }
        root.querySelector("#pocket-rename").addEventListener("submit", event => {
            event.preventDefault();
            saveName();
        });
        onAction(root, {"leave-settings": (_, event) => {
            if (nameValid(name.value) && name.value.trim() !== demo.name && !saveName()) {
                event.preventDefault();
                if (activeTab !== "pet") selectTab(tabButtons[0]);
                name.focus();
            }
        }});
        name.addEventListener("input", () => {
            if (name.readOnly) return;
            renameDraft.name = name.value;
            if (currentNotice && currentNotice.key === renameDraft.status) showNotice(null);
            renameDraft.status = null;
            name.removeAttribute("aria-invalid");
        });
        const saveApp = root.querySelector("#save-app");
        function updateSaveButton() {
            saveApp.disabled = language.value === demo.language && autostart.checked === demo.autostart;
        }
        function editApp() {
            appDraft = {language: language.value, autostart: autostart.checked};
            updateSaveButton();
            if (currentNotice?.key === preferencesSaved || Object.values(programErrors).includes(currentNotice?.key)) {
                showNotice(null);
            }
        }
        if (appDraft) {
            language.value = appDraft.language;
            autostart.checked = appDraft.autostart;
            updateSaveButton();
        }
        language.addEventListener("change", editApp);
        autostart.addEventListener("change", editApp);
        saveApp.addEventListener("click", () => {
            const languageChanged = language.value !== demo.language;
            if (state === "preferences" && languageChanged) {
                showNotice("PreferencesError", language);
                return;
            }
            if (state === "autostart" && autostart.checked !== demo.autostart) {
                showNotice("AutostartError", autostart);
                return;
            }
            demo.language = language.value;
            demo.autostart = autostart.checked;
            appDraft = null;
            updateSaveButton();
            showNotice(preferencesSaved, languageChanged ? language : autostart);
            if (languageChanged) {
                locale.value = demo.language === "system" ? "ru" : demo.language;
                render({focusId: language.id});
            }
        });
    }

    add(settings, "pocket", "SettingsTitle", settingsStates, (state, previous) => {
        const sameState = previous?.id === settings && previous.state === state;
        const returning = previous?.id === "pocket-tutorial" && previous.context[0] === settings
            && (previous.context[1] ?? "default") === state;
        const fromLicenses = previous?.id === licenses && (previous.context[0] ?? "default") === state;
        const fromReplacement = (previous?.id === confirmation || previous?.id === replacement)
            && (previous.context[0] ?? "default") === state;
        const fromAccount = ["pocket-account", "pocket-friends"].includes(previous?.id) && previous.context[0] === settings
            && (previous.context[1] ?? "default") === state;
        if (renameDraft?.state !== state || (!sameState && !returning && !fromLicenses && !fromReplacement && !fromAccount)) {
            renameDraft = {state, name: state === "invalid" ? "" : demo.name, status: renameStatuses[state]};
            appDraft = null;
            const key = renameDraft.status ?? programErrors[state];
            currentNotice = key ? {key, origin: {preferences: "app-language", autostart: "autostart"}[state] ?? "pet-name"} : null;
        }
        if (!sameState) {
            const showProgram = fromLicenses || fromAccount || (!returning && !fromReplacement && programErrors[state]);
            activeTab = showProgram ? "app" : "pet";
        }
        return settingsView(state, previous, renameDraft, activeTab, currentNotice);
    }, bindSettings, presentation);

    add(confirmation, "pocket", "ConfirmReplace", {default: normal}, (_, previous, [sourceState]) => {
        const state = Object.hasOwn(settingsStates, sourceState) ? sourceState : "default";
        const draft = previous?.id === settings && renameDraft?.state === state ? renameDraft : undefined;
        const replaceRoute = state === "default" ? replacement : `${replacement}/replace/${state}`;
        return settingsView(state, undefined, draft) + `
        <dialog class="petty pocket-window pocket-dialog stack" aria-labelledby="pocket-replace-title"
                aria-describedby="pocket-replace-warning" style="--window-width:420px">
            <h2 id="pocket-replace-title">${label("ConfirmReplace")}</h2>
            <div class="pocket-display stack-tight">
                <p class="pocket-pet-name">${h(demo.name)}</p>
                <p class="pocket-body" id="pocket-replace-warning">${label("ConfirmNew")}</p>
            </div>
            ${actions(control("Cancel", {href: settingsRoute(state), autofocus: true, ...initialFocus}),
                control("ConfirmReplace", {href: replaceRoute, className: "danger"}))}
        </dialog>`;
    }, (_, root) => {
        const dialog = root.querySelector("dialog");
        dialog.addEventListener("cancel", event => {
            event.preventDefault();
            dialog.querySelector("[autofocus]").click();
        });
        dialog.showModal();
    }, presentation);

    const firstSelection = {slot: "species"};
    const defaultAppearance = data.variants.find(item => item.image === defaultPet);
    const savePet = () => {
        demo.name = creator.name.trim();
        demo.pet = data.variants.find(item => item.character === creator.coat);
        demo.needs = demo.initialNeeds();
        go("pocket-scene");
    };

    add(firstPet, "pocket", ["Первый питомец", "First pet"], {default: normal}, (_, previous) => {
        if (previous?.id !== firstPet) {
            resetCreator(defaultAppearance);
            firstSelection.slot = "species";
            firstSelection.error = null;
        }
        return pocketCreator.form({
            title: ["Карманный питомец", "Pocket pet"], selection: firstSelection,
            exit: {route: "pocket-tutorial", caption: "Cancel"}
        });
    }, (_, root) => pocketCreator.bind(root.querySelector("form"), {selection: firstSelection, created: savePet}), presentation);

    const recovery = (state, sourceState) => state === "corrupt" || state === "no-assets" || sourceState === "recovery";
    const selection = {slot: "species"};
    let unavailableCoat;
    function creatorView(state, previous, [sourceState]) {
        const recovering = recovery(state, sourceState);
        if (previous?.id !== replacement || recovery(previous.state, previous.context[0]) !== recovering) {
            resetCreator(recovering ? defaultAppearance : demo.pet);
            selection.slot = "species";
        }
        if (previous?.id !== replacement || previous.state !== state) {
            selection.error = {"invalid": "NameInvalid", "save-error": "PetSaveError"}[state];
            if (state === "invalid") creator.name = "";
            if (state === "asset-error") {
                unavailableCoat = creator.coat;
                selection.slot = "coat";
            }
        }
        return pocketCreator.form({
            title: "NewPetTitle", selection,
            exit: sourceState === "recovery" ? {route: "pocket-system/recovery", caption: "Cancel"}
                : recovering ? {route: "pocket-tutorial", caption: "Quit"} : {route: settingsRoute(sourceState), caption: "Cancel"},
            warning: state === "corrupt" ? "CorruptState" : null,
            noAssets: state === "no-assets",
            unavailable: state === "asset-error" && creator.coat === unavailableCoat
        });
    }

    add(replacement, "pocket", "NewPetTitle", creatorStates, creatorView, (state, root) => {
        pocketCreator.bind(root.querySelector("form"), {
            selection,
            created: () => {
                if (state === "save-error") return "PetSaveError";
                savePet();
            }
        });
    }, presentation);

    add(licenses, "pocket", "Licenses", {default: normal}, (_, __, [sourceState]) => `
        <section class="petty pocket-window stack" aria-label="${label("Licenses")}" style="--window-width:700px">
            <header class="pocket-heading">
                <h2>${label("Licenses")}</h2>
                ${closeControl(settingsRoute(sourceState), initialFocus)}
            </header>
            <pre class="pocket-display pocket-body pocket-licenses" tabindex="0" lang="en"
                 aria-label="${label("Licenses")}">${h(data.licenses)}</pre>
        </section>`, (_, root) => {
        const licenseWindow = root.querySelector(".pocket-window");
        licenseWindow.addEventListener("keydown", event => {
            if (event.key === "Escape") licenseWindow.querySelector(".pocket-close").click();
        });
    }, presentation);
})();
