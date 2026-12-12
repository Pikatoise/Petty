"use strict";

const petCreator = (() => {
    const {data, demo, t, label, attrs, locale} = catalog;
    const creator = {species: "cat", breed: "british-shorthair", coat: demo.pet.character, name: "Kitty"};
    const speciesName = species => species === "cat" ? "SpeciesCat" : "SpeciesDog";
    const breeds = ["cat", "dog"].map(species => [species, [...new Set(data.variants
        .filter(variant => variant.speciesId === species).map(variant => variant.breedId))]]);
    const breedsFor = species => Object.fromEntries(breeds)[species]
        .toSorted((left, right) => t(`Breed-${left}`).localeCompare(t(`Breed-${right}`), locale.value));
    const coatsFor = breed => data.variants.filter(variant => variant.breedId === breed)
        .toSorted((left, right) => Number(right.isDefault) - Number(left.isDefault) || left.character.localeCompare(right.character));
    const nameValid = value => Boolean(value.trim()) && value.length <= 24 && !/[\u0000-\u001f\u007f-\u009f]/.test(value);
    const resetCreator = variant => Object.assign(creator, {
        species: variant.speciesId, breed: variant.breedId, coat: variant.character, name: "Kitty"
    });
    function chooseBreed(breed) {
        creator.breed = breed;
        creator.coat = coatsFor(breed)[0].character;
    }
    function chooseSpecies(species) {
        creator.species = species;
        chooseBreed(species === "cat" ? "british-shorthair" : breedsFor(species)[0]);
    }
    function stepCoat(direction) {
        const coats = coatsFor(creator.breed);
        const index = coats.findIndex(variant => variant.character === creator.coat);
        creator.coat = coats[(index + direction + coats.length) % coats.length].character;
    }

    function notificationRow(key, {warning = false, id} = {}) {
        return `<div class="creator-notice-row">
            <span class="creator-notice-icon${warning ? " is-warning" : ""}" aria-hidden="true"></span>
            <p${attrs({id, role: id ? "alert" : null, "data-creator-validation": Boolean(id),
                "data-notice-key": key})}>${key ? label(key) : ""}</p>
        </div>`;
    }

    function speakerNotice(contents, {id, className = "", hidden = false} = {}) {
        return `<div class="creator-speaker-anchor">
            <span class="pocket-speaker" aria-hidden="true"></span>
            <div${attrs({id, class: `creator-notice ${className}`.trim(), hidden})}>
                <button class="creator-notice-dismiss" type="button"
                    aria-label="${label(["Закрыть уведомление", "Dismiss notification"])}"></button>
                <div class="creator-notice-frame">
                    <div class="creator-notice-body">
                        ${contents}
                    </div>
                </div>
                <span class="creator-notice-tail" aria-hidden="true"></span>
            </div>
        </div>`;
    }

    function notifications({id, warning, error, validation}) {
        return speakerNotice(`${warning ? notificationRow(warning, {warning: true}) : ""}
            ${error ? notificationRow(error) : ""}${notificationRow(validation, {id})}`);
    }

    const noticeObserver = new ResizeObserver(entries => {
        for (const {target} of entries) {
            if (!target.isConnected) {
                noticeObserver.unobserve(target);
                continue;
            }
            target.closest(".creator-notice-host").style.setProperty("--creator-notice-height", `${target.offsetHeight}px`);
        }
    });
    const observeNotice = notice => noticeObserver.observe(notice);

    const dismissedNotices = new Map();
    window.addEventListener("hashchange", () => dismissedNotices.clear());

    function bindNotifications(root, name, id) {
        const dismissed = dismissedNotices.get(id) ?? new Set();
        dismissedNotices.set(id, dismissed);
        const output = root.querySelector(`#${id}`);
        const notice = output.closest(".creator-notice");
        const messages = notice.querySelectorAll(".creator-notice-row p");
        for (const message of messages) {
            message.parentElement.hidden = dismissed.has(message.dataset.noticeKey);
        }
        observeNotice(notice);
        notice.addEventListener("click", () => {
            const hadFocus = notice.contains(document.activeElement);
            for (const message of messages) {
                if (message.textContent) dismissed.add(message.dataset.noticeKey);
                message.parentElement.hidden = true;
            }
            if (hadFocus) {
                const next = name.disabled ? notice.closest(".creator-notice-host").querySelector("a[href]") : name;
                next?.focus({preventScroll: true});
            }
        });
        return error => {
            if (error) dismissed.delete(error);
            output.dataset.noticeKey = error ?? "";
            output.parentElement.hidden = false;
            output.textContent = error ? t(error) : "";
            if (error === "NameInvalid") name.setAttribute("aria-invalid", "true");
            else name.removeAttribute("aria-invalid");
        };
    }

    return {creator, speciesName, breedsFor, coatsFor, chooseBreed, chooseSpecies, stepCoat, nameValid, resetCreator,
        notifications, bindNotifications, speakerNotice, observeNotice};
})();
