"use strict";

const pocketCreator = (() => {
    const {t, h, label, attrs, input, sprite, pixelIcon, render, onAction} = catalog;
    const {creator, speciesName, breedsFor, coatsFor, chooseBreed, chooseSpecies, stepCoat, nameValid,
        notifications, bindNotifications} = petCreator;
    const species = ["cat", "dog"];
    const slots = {species: "SpeciesLabel", breed: ["Порода", "Breed"], coat: ["Окрас", "Coat"]};
    const portraitTitle = ["Портрет питомца", "Pet portrait"];
    const scenery = '<i class="pixel-cloud"></i><i class="pixel-ground"></i>';
    const cycle = (values, value, direction) => values[(values.indexOf(value) + direction + values.length) % values.length];

    function portrait(image, size, {miniature = false, description} = {}) {
        return `<div class="study-scene scene-pocket"${attrs({"aria-hidden": miniature ? "true" : null,
            role: miniature ? null : "img", "aria-label": description})}>
            ${scenery}${sprite(image, size, 0, 8, "", !miniature)}</div>`;
    }

    function form({title, selection, exit, warning, noAssets = false, unavailable = false}) {
        const {slot, error} = selection;
        const coats = coatsFor(creator.breed);
        const index = coats.findIndex(item => item.character === creator.coat);
        const values = {species: t(speciesName(creator.species)), breed: t(`Breed-${creator.breed}`),
            coat: t("CoatPositionFormat", index + 1, coats.length)};
        const description = `${t(portraitTitle)} · ${values.breed} · ${values.coat}`;
        const rocker = (action, caption, icon) => `<button${attrs({type: "button", id: `study-${action}`,
            "data-action": action, "aria-label": `${t(caption)} · ${t(slots[slot])}`, disabled: noAssets})}>${pixelIcon(icon)}</button>`;
        const submit = `<button type="submit" class="study-submit"${attrs({disabled: noAssets || unavailable})}>
            ${label("CreatePet")} ${pixelIcon("check")}</button>`;
        const appearanceError = noAssets ? "NoSprites" : unavailable ? "AppearanceLoadError" : null;
        return `<div class="pocket-case">
            <header class="concept-header"><h2>${label(title)}</h2>
                ${notifications({id: "study-error", warning, error: appearanceError, validation: error})}
            </header>
            <div class="pocket-screen">
                ${appearanceError ? `<div class="study-scene scene-pocket" aria-hidden="true">
                    ${scenery}</div>`
                    : portrait(coats[index].image, 124, {description})}
                <div><span data-live-name>${noAssets ? "—" : h(creator.name.trim()) || "—"}</span>
                    <small>${noAssets ? "— · —" : `${h(values.species)} · ${h(values.breed)}`}</small></div>
            </div>
            <div class="pocket-controls">
                <div class="pocket-slots" role="group" aria-label="${label(["Параметр", "Setting"])}">
                    ${Object.entries(slots).map(([key, caption]) => `<button${attrs({type: "button", id: `slot-${key}`, value: key,
                        "data-action": "slot", "aria-pressed": String(slot === key), disabled: noAssets})}>${label(caption)}</button>`).join("")}
                </div>
                <div class="pocket-rocker">
                    ${rocker("rewind", ["Предыдущее значение", "Previous value"], "arrow-left")}
                    <output aria-live="polite">${noAssets ? "—" : h(values[slot])}</output>
                    ${rocker("advance", ["Следующее значение", "Next value"], "arrow-right")}
                </div>
                <label class="study-field pocket-name-field"><span>${label("NameLabel")}</span>${input({id: "study-name",
                    value: noAssets ? "" : creator.name, placeholder: noAssets ? "—" : null, maxlength: 24,
                    autocomplete: "off", "aria-describedby": "study-error",
                    "aria-invalid": error === "NameInvalid" ? "true" : null, disabled: noAssets})}</label>
                ${exit ? `<div class="pocket-creator-actions">
                    <a class="pocket-creator-cancel" href="#${exit.route}">${label(exit.caption)}</a>${submit}
                </div>` : submit}
            </div>
        </div>`;
    }

    function bind(form, {selection, created, nameChanged}) {
        const name = form.querySelector("#study-name");
        const showValidation = bindNotifications(form, name, "study-error");
        function showError(error) {
            selection.error = error;
            showValidation(error);
        }
        function move(target, direction) {
            if (selection.slot === "species") chooseSpecies(cycle(species, creator.species, direction));
            if (selection.slot === "breed") chooseBreed(cycle(breedsFor(creator.species), creator.breed, direction));
            if (selection.slot === "coat") stepCoat(direction);
            render({focusId: target.id});
        }
        onAction(form, {
            slot: target => {
                selection.slot = target.value;
                render({focusId: target.id});
            },
            rewind: target => move(target, -1),
            advance: target => move(target, 1)
        });
        name.addEventListener("input", () => {
            if (name.disabled) return;
            creator.name = name.value;
            form.querySelector("[data-live-name]").textContent = name.value.trim() || "—";
            if (selection.error !== "NameInvalid" || nameValid(name.value)) showError(null);
            nameChanged?.(name.value);
        });
        form.addEventListener("submit", event => {
            event.preventDefault();
            if (form.querySelector("button[type=submit]").disabled) return;
            if (!nameValid(creator.name)) {
                showError("NameInvalid");
                name.focus();
                return;
            }
            const error = created();
            if (error) showError(error);
        });
    }

    return {form, bind, portrait, scenery};
})();
