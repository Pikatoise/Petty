"use strict";

(() => {
    const {add, data, t, h, label, attrs, sprite, option, render} = catalog;
    const {creator, speciesName, breedsFor, coatsFor, chooseBreed, chooseSpecies, stepCoat, nameValid, originalForm, bindOriginal} = petCreator;
    const route = "creator-studies";
    const galleryTitle = ["Варианты первого питомца", "First-pet concepts"];
    const galleryLink = ["Все варианты", "All concepts"];
    const originalTitle = ["Исходное окно", "Original window"];
    const coatLabel = ["Окрас", "Coat"];
    const breedLabel = ["Порода", "Breed"];
    const concepts = {
        garden: {
            title: ["Оранжерея", "Conservatory"],
            summary: ["Питомец у окна и все настройки под рукой.", "A pet by the window with every setting in reach."],
            breed: "british-shorthair"
        },
        atlas: {
            title: ["Атлас пород", "Breed atlas"],
            summary: ["Выбор породы прямо в иллюстрированном указателе.", "Pick a breed from an illustrated index."],
            breed: "beagle"
        },
        passport: {
            title: ["Паспорт питомца", "Pet passport"],
            summary: ["Заполнение документа с живым портретом и подписью.", "Fill out an identity document with a live portrait and signature."],
            breed: "siamese"
        },
        story: {
            title: ["Книга знакомств", "Storybook"],
            summary: ["Три разворота от первой встречи до имени.", "Three spreads from the first meeting to a name."],
            breed: "golden-retriever"
        },
        pocket: {
            title: ["Карманный питомец", "Pocket pet"],
            summary: ["Перебор параметров кнопками карманной консоли.", "Cycle through choices on a handheld console."],
            breed: "cardigan-corgi"
        },
        studio: {
            title: ["Фотолаборатория", "Photo studio"],
            summary: ["Сравнение окрасов на контактном листе.", "Compare coats side by side on a contact sheet."],
            breed: "maine-coon"
        }
    };
    const ids = Object.keys(concepts);
    const states = {gallery: galleryLink, ...Object.fromEntries(ids.map(id => [id, concepts[id].title]))};
    const steps = [["Знакомство", "Meet"], ["Внешность", "Appearance"], ["Имя", "Name"]];
    const pocketSelection = {slot: "species"};
    let chapter = 0;
    let comparing = false;
    let submitted;
    const variant = () => coatsFor(creator.breed).find(item => item.character === creator.coat);
    const breedName = id => t(`Breed-${id}`);
    const coatNumber = () => coatsFor(creator.breed).findIndex(item => item.character === creator.coat) + 1;
    const petImage = (size, image = variant().image, idle = false) => sprite(image, size, 0, 8, "", idle);
    const url = id => `#${route}${id ? "/" + id : ""}`;
    const link = (id, body, className = "") => `<a class="${className}" href="${url(id)}">${body}</a>`;
    const action = (name, body, labelText, extra = {}) => `<button${attrs({type: "button", "data-study-action": name,
        "aria-label": labelText, ...extra})}>${body}</button>`;
    const chevron = direction => `<span aria-hidden="true">${direction < 0 ? "←" : "→"}</span>`;
    const paw = '<i class="study-paw" aria-hidden="true"></i>';
    const speciesTitle = () => t(speciesName(creator.species));
    const descriptor = () => `${h(speciesTitle())} · ${h(breedName(creator.breed))}`;
    const sceneTitle = ["Портрет питомца", "Pet portrait"];
    const field = (title, content) => `<label class="study-field"><span>${label(title)}</span>${content}</label>`;
    const selectField = (key, title, choices, name) => field(title, `<select id="study-${key}">${choices.map(value =>
        option(value, name(value), creator[key] === value)).join("")}</select>`);
    const speciesField = () => selectField("species", "SpeciesLabel", ["cat", "dog"], id => t(speciesName(id)));
    const breedField = () => selectField("breed", breedLabel, breedsFor(creator.species), breedName);
    const nameField = () => field("NameLabel", `<input${attrs({id: "study-name", value: creator.name, maxlength: 24,
        autocomplete: "off", "aria-describedby": "study-error"})}>`);
    const submit = (icon = '<span aria-hidden="true">↗</span>') =>
        `<button type="submit" class="study-submit">${label("CreatePet")} ${icon}</button>`;
    const error = () => '<p class="study-error" id="study-error" role="alert"></p>';
    const coatText = () => t("CoatPositionFormat", coatNumber(), coatsFor(creator.breed).length);
    const coatDial = () => `<div class="study-dial">${action("coat-prev", chevron(-1), t("PreviousCoat"), {id: "study-coat-prev"})}
        <span>${h(coatText())}</span>${action("coat-next", chevron(1), t("NextCoat"), {id: "study-coat-next"})}</div>`;
    const speciesTabs = () => `<div class="study-species" role="group" aria-label="${label("SpeciesLabel")}">${["cat", "dog"].map(id =>
        action("species", label(speciesName(id)), undefined, {value: id, id: `species-${id}`, "aria-pressed": id === creator.species ? "true" : "false"})).join("")}</div>`;

    function scenery(kind, image, size, miniature = false, description = "") {
        description = miniature ? null : description || t(sceneTitle) + " · " + breedName(creator.breed) + " · " + coatText();
        if (kind === "pocket") return pocketCreator.portrait(image, size, {miniature, description});
        let decoration = "";
        if (kind === "garden") {
            decoration = '<i class="garden-window"></i><i class="garden-branch left"></i><i class="garden-branch right"></i><i class="garden-sill"></i>';
        } else if (kind === "story") {
            decoration = '<i class="story-sun"></i><i class="story-hill far"></i><i class="story-hill near"></i><i class="story-grasses"></i>';
        } else if (kind === "passport") {
            decoration = '<i class="passport-ring"></i>';
        } else if (kind === "studio") {
            decoration = '<i class="studio-corners"></i>';
        }
        return `<div class="study-scene scene-${kind}"${attrs({"aria-hidden": miniature ? "true" : null, role: miniature ? null : "img",
            "aria-label": description})}>
            ${decoration}${petImage(size, image, !miniature)}</div>`;
    }

    function cover(id) {
        const image = coatsFor(concepts[id].breed)[0].image;
        if (id === "atlas") {
            return `<span class="mini-index">${["beagle", "poodle", "dachshund"].map(breed =>
                `<i>${petImage(49, coatsFor(breed)[0].image)}</i>`).join("")}</span>`;
        }
        if (id === "passport") {
            return `<span class="mini-pass">${scenery(id, image, 54, true)}<i></i>${paw}</span>`;
        }
        if (id === "pocket") {
            return `<span class="mini-device">${scenery(id, image, 54, true)}<i></i><b></b></span>`;
        }
        if (id === "studio") {
            return `<span class="mini-film">${coatsFor(concepts[id].breed).slice(0, 3).map(item =>
                `<i>${petImage(49, item.image)}</i>`).join("")}</span>`;
        }
        return scenery(id, image, 79, true);
    }

    function gallery() {
        return `<div class="study-gallery"><div class="study-grid">${ids.map(id => link(id,
            `<div class="study-cover cover-${id}">${cover(id)}</div><div class="study-card-copy"><h2>${label(concepts[id].title)}</h2>
            <p>${label(concepts[id].summary)}</p><span class="card-arrow" aria-hidden="true">↗</span></div>`, "study-card")).join("")}</div>
            <a class="study-baseline-link" href="#creator">${label(originalTitle)} <span aria-hidden="true">→</span></a></div>`;
    }

    const liveName = () => `<span data-live-name>${h(creator.name.trim()) || "—"}</span>`;
    const header = (id, after = "") => `<header class="concept-header"><h2>${label(concepts[id].title)}</h2>${after}</header>`;
    const portrait = (id, size) => scenery(id, variant().image, size);

    function garden() {
        return `${header("garden", paw)}<div class="garden-layout"><div class="garden-display">${portrait("garden", 155)}
            <div class="garden-caption">${liveName()}<small>${h(breedName(creator.breed))}</small></div></div>
            <section class="study-fields">${speciesTabs()}${breedField()}${coatDial()}${nameField()}${error()}${submit()}</section></div>`;
    }

    function atlas() {
        return `${header("atlas", speciesTabs())}<div class="atlas-layout">
            <section class="atlas-index" aria-label="${label(breedLabel)}">${breedsFor(creator.species).map(breed =>
                action("breed", petImage(48, coatsFor(breed)[0].image) + `<span>${h(breedName(breed))}</span>`, undefined, {
                    id: `atlas-${breed}`, value: breed, "aria-pressed": breed === creator.breed ? "true" : "false"
                })).join("")}</section>
            <section class="atlas-specimen"><h3>${h(breedName(creator.breed))}</h3>${portrait("atlas", 126)}${coatDial()}
                ${nameField()}${error()}${submit()}</section></div>`;
    }

    function passport() {
        return `${header("passport", paw)}<div class="passport-paper"><div class="passport-photo">${portrait("passport", 135)}
            <div class="passport-signature">${liveName()}</div></div><section class="passport-fields">
            ${nameField()}${speciesField()}${breedField()}${coatDial()}</section></div>
            <div class="passport-footer"><div class="passport-seal" aria-hidden="true">${paw}</div>${error()}${submit()}</div>`;
    }

    function story() {
        const panels = [
            () => `${speciesTabs()}${breedField()}`,
            () => coatCards("story"),
            () => `${nameField()}<p class="story-recap">${descriptor()} · ${h(coatText())}</p>${error()}`
        ];
        return `<div class="story-book"><div class="story-picture">${portrait("story", 142)}<span>${liveName()}</span></div>
            <section class="story-page"><nav class="story-steps" aria-label="${label(["Главы", "Chapters"])}">${steps.map((step, i) =>
                action("chapter", String(i + 1), t(step), {id: `chapter-${i}`, value: i, "aria-current": chapter === i ? "step" : null})).join("")}</nav>
            <h2 id="chapter-title" tabindex="-1">${label([["Первая встреча", "First meeting"], ["Какого окраса?", "Which coat?"], ["Как тебя зовут?", "What’s your name?"]][chapter])}</h2>
            ${panels[chapter]()}<div class="story-actions">${chapter ? action("chapter", label(["Назад", "Back"]), undefined, {value: chapter - 1}) : ""}
            ${chapter < 2 ? action("chapter", label(["Дальше", "Next"]) + " →", undefined, {value: chapter + 1, class: "study-submit"}) : submit()}</div></section></div>`;
    }

    function pocket() {
        return pocketCreator.form({title: concepts.pocket.title, selection: pocketSelection});
    }

    function coatCards(style) {
        return `<div class="coat-frames frames-${style}" role="group" aria-label="${label(coatLabel)}">${coatsFor(creator.breed).map((coat, i) =>
            action("coat", petImage(style === "studio" ? 55 : 48, coat.image) + `<span>${String(i + 1).padStart(2, "0")}</span>`,
                t("CoatPositionFormat", i + 1, coatsFor(creator.breed).length), {id: `frame-${i}`, value: coat.character,
                    "aria-pressed": coat.character === creator.coat ? "true" : "false"})).join("")}</div>`;
    }

    function studio() {
        return `${header("studio", '<span class="studio-lens" aria-hidden="true"></span>')}<div class="studio-layout"><section class="studio-image">
            ${portrait("studio", 153)}<div>${liveName()}<small>${h(coatText())}</small></div></section>
            <section class="study-fields">${speciesField()}${breedField()}${nameField()}${error()}${submit()}</section></div>${coatCards("studio")}`;
    }

    const forms = {garden, atlas, passport, story, pocket, studio};
    function success(id) {
        const {pet, name, coatIndex} = submitted;
        const details = [t(speciesName(pet.speciesId)), breedName(pet.breedId), t("CoatPositionFormat", coatIndex, coatsFor(pet.breedId).length)].join(" · ");
        return `<section class="study-result">${scenery(id, pet.image, 135, false, name + " · " + details)}
            <h2 tabindex="-1" id="study-complete">${label(["Питомец создан", "Pet created"])}</h2>
            <p><strong>${h(name)}</strong> · ${h(details)}</p>
            ${action("edit", label(["Вернуться к выбору", "Edit pet"]), undefined, {class: "study-submit"})}</section>`;
    }

    function view(id, previous) {
        if (id === "gallery") return gallery();
        if (id === "pocket" && (previous?.id !== route || previous.state !== id)) pocketSelection.error = null;
        const current = ids.indexOf(id);
        return `<div class="study-view"><nav class="study-nav" aria-label="${label(galleryTitle)}">
            ${link("", "← " + label(galleryLink))}<div>
            ${link(ids[(current + ids.length - 1) % ids.length], chevron(-1) + '<span class="study-sr">' + label(["Предыдущий вариант", "Previous concept"]) + "</span>")}
            <span>${current + 1} / ${ids.length}</span>
            ${link(ids[(current + 1) % ids.length], chevron(1) + '<span class="study-sr">' + label(["Следующий вариант", "Next concept"]) + "</span>")}</div></nav>
            <div class="study-intro"><div><h2>${label(concepts[id].title)}</h2><p>${label(concepts[id].summary)}</p></div>
            ${action("compare", label(comparing ? ["Скрыть исходное окно", "Hide original"] : ["Сравнить с исходным", "Compare with original"]),
                undefined, {id: "study-compare", class: "compare-toggle", "aria-expanded": String(comparing)})}</div>
            <div class="study-comparison${comparing ? " is-open" : ""}"><div class="study-viewport">
            <form novalidate class="concept concept-${id}${id === "pocket" ? " creator-notice-host" : ""}" id="study-form">${submitted?.id === id ? success(id) : forms[id]()}</form></div>
            ${comparing ? `<section class="study-original"><h3>${label(originalTitle)}</h3>${originalForm("first", true)}</section>` : ""}</div></div>`;
    }

    function bind(id, root) {
        if (id === "gallery") return;
        const form = root.querySelector("#study-form");
        function created() {
            submitted = {id, pet: variant(), name: creator.name.trim(), coatIndex: coatNumber()};
            render({focusId: "study-complete"});
        }
        function updateNames(value) {
            root.querySelectorAll("[data-live-name]").forEach(node => { node.textContent = value.trim() || "—"; });
            root.querySelectorAll("#creator-name, #study-name").forEach(node => {
                if (node.value !== value) node.value = value;
            });
            if (nameValid(value)) {
                if (id === "pocket") pocketSelection.error = null;
                root.querySelectorAll("#study-error, [data-creator-validation]").forEach(node => { node.textContent = ""; });
                root.querySelectorAll("#creator-name, #study-name").forEach(node => node.removeAttribute("aria-invalid"));
            }
        }
        root.querySelector(".compare-toggle").addEventListener("click", () => {
            comparing = !comparing;
            render({focusId: "study-compare"});
        });
        const reference = root.querySelector(".study-original");
        if (reference) bindOriginal("first", reference, {created, nameChanged: updateNames});
        if (id === "pocket" && submitted?.id !== id) {
            pocketCreator.bind(form, {selection: pocketSelection, created, nameChanged: updateNames});
            return;
        }
        form.addEventListener("change", event => {
            const control = event.target;
            if (control.id === "study-species") chooseSpecies(control.value);
            else if (control.id === "study-breed") chooseBreed(control.value);
            else return;
            render({focusId: control.id});
        });
        form.querySelector("#study-name")?.addEventListener("input", event => {
            creator.name = event.target.value;
            updateNames(creator.name);
        });
        form.addEventListener("click", event => {
            const control = event.target.closest("[data-study-action]");
            if (!control) return;
            let focusId = control.id;
            switch (control.dataset.studyAction) {
                case "species": if (creator.species !== control.value) chooseSpecies(control.value); break;
                case "breed": if (creator.breed !== control.value) chooseBreed(control.value); break;
                case "coat": creator.coat = control.value; break;
                case "coat-prev": stepCoat(-1); break;
                case "coat-next": stepCoat(1); break;
                case "chapter": chapter = Number(control.value); focusId = "chapter-title"; break;
                case "edit": submitted = undefined; focusId = id === "story" ? "chapter-title" : "study-name"; break;
                default: return;
            }
            render({focusId});
            if (control.dataset.studyAction === "breed") document.getElementById(focusId)?.scrollIntoView({block: "nearest"});
        });
        form.addEventListener("submit", event => {
            event.preventDefault();
            if (id === "story" && chapter < 2) { chapter++; render({focusId: "chapter-title"}); return; }
            if (!nameValid(creator.name)) {
                form.querySelector("#study-error").textContent = t("NameInvalid");
                const field = form.querySelector("#study-name");
                field.setAttribute("aria-invalid", "true");
                field.focus();
                return;
            }
            created();
        });
    }

    add(route, "onboarding", galleryTitle, states, view, bind, {
        edition: ["Дизайн первого запуска · Раунд 1", "First-run design · Round 1"], customNavigation: true
    });
})();
