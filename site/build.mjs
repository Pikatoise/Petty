import { mkdirSync, copyFileSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const tag = process.argv[2];
if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw Error('Expected a desktop release tag like v2.1.0');

const base = 'https://pikatoise.github.io/Petty/';
const repo = 'https://github.com/Pikatoise/Petty';
const download = repo + '/releases/latest/download/Petty.exe';
const runtime = 'https://dotnet.microsoft.com/download/dotnet/10.0';
const out = 'artifacts/site/Petty/';
const pages = new Map();
mkdirSync(out + 'breeds', { recursive: true });
for (const file of ['style.css', 'preview.png']) copyFileSync('site/' + file, out + file);
copyFileSync('assets/sprites/tray-cat.png', out + 'icon.png');
for (const file of ['desktop-life.gif', 'incoming-letter.png', 'settings.png']) {
    copyFileSync('assets/readme/' + file, out + file);
}
const readBreeds = file => [...readFileSync(file, 'utf8').matchAll(/src="assets\/readme\/breeds\/([\w-]+\.png)"[^>]*><br>([^|]+) \|/g)];
const breeds = readBreeds('README.md');
if (breeds.length !== 24) throw Error('Check the breed table');
for (const [, file] of breeds) copyFileSync('assets/readme/breeds/' + file, out + 'breeds/' + file);

const scene = `<div class="scene" aria-hidden="true">
    <i class="sun"></i><i class="cloud"></i><i class="cloud small"></i>
    <i class="hill"></i><i class="hill right"></i>
    <div class="pair"><img src="/Petty/breeds/british-shorthair.png" alt="">
    <span>♥</span><img src="/Petty/breeds/cardigan-corgi.png" alt=""></div>
    <div class="ground"></div></div>`;

for (const lang of ['en', 'ru']) {
    const t = (en, ru) => lang === 'en' ? en : ru;
    const root = '/Petty/' + t('', 'ru/');
    const links = {
        'features/': t('Care', 'Уход'),
        'customization/': t('Breeds', 'Породы'),
        'friends/': t('Letters', 'Письма'),
        'faq/': t('FAQ', 'Вопросы'),
        'download/': t('Download', 'Скачать')
    };
    const button = `<a class="button" href="${download}">↓ &nbsp;${t('Download', 'Скачать')} Petty.exe</a>`;
    const requirements = `Windows 11 x64 · <a href="${runtime}">.NET 10 Desktop Runtime x64</a>`;
    const release = `<a href="${repo}/releases/tag/${tag}">Petty ${tag}</a>`;
    const app = {
        '@context': 'https://schema.org', '@type': 'SoftwareApplication',
        name: 'Petty', url: base + t('', 'ru/'), image: base + 'preview.png',
        author: { '@type': 'Person', name: 'Pikatoise', url: 'https://github.com/Pikatoise' },
        sameAs: repo, license: repo + '/blob/master/LICENSE.txt',
        applicationCategory: 'EntertainmentApplication', operatingSystem: 'Windows 11 x64',
        softwareRequirements: '.NET 10 Desktop Runtime x64', softwareVersion: tag.slice(1),
        downloadUrl: download, inLanguage: ['en', 'ru'],
        offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD' }
    };

    function page(path, title, description, content) {
        const url = app.url + path;
        const alternate = base + t('ru/', '') + path;
        const nav = Object.entries(links).map(([slug, label]) =>
            `<a href="${root + slug}"${path === slug ? ' aria-current="page"' : ''}>${label}</a>`).join('');
        pages.set(url, `<!doctype html>
<html lang="${lang}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title}</title>
    <meta name="description" content="${description}">
    <link rel="canonical" href="${url}">
    <link rel="alternate" hreflang="en" href="${base + path}">
    <link rel="alternate" hreflang="ru" href="${base}ru/${path}">
    <link rel="alternate" hreflang="x-default" href="${base + path}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Petty">
    <meta property="og:locale" content="${t('en_US', 'ru_RU')}">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${base}preview.png">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="/Petty/icon.png">
    <link rel="stylesheet" href="/Petty/style.css">
    <script async data-project="94cde1224dc1f413" referrerpolicy="no-referrer" src="https://functions.yandexcloud.net/d4ek82u5jhlro2fc9mns?tracker=1"></script>
    ${path ? '' : `<script type="application/ld+json">${JSON.stringify({ ...app, description })}</script>`}
</head>
<body>
<header>
    <a class="logo" href="${root}"><img src="/Petty/icon.png" width="38" alt="">Petty</a>
    <nav>${nav}</nav>
    <a lang="${t('ru', 'en')}" href="${new URL(alternate).pathname}">${t('Русский', 'English')}</a>
</header>
<main>${path ? `<article><small>Petty / ${links[path]}</small><h1>${title.split(' | ')[0]}</h1><p>${description}</p>${content}</article>` : content}</main>
<footer>${release}<a href="${repo}">GitHub ↗</a><a href="${repo}/blob/master/LICENSE.txt">MIT</a><a href="${repo}/issues">${t('Report a bug', 'Сообщить об ошибке')}</a></footer>
</body>
</html>`);
    }

    const intro = t('Petty is a free, open-source desktop pet for Windows 11. Raise a pixel-art cat or dog offline. Connect to a shared server to send letters with your pet.',
        'Petty — бесплатный виртуальный питомец для рабочего стола Windows 11 с открытым исходным кодом. Растите кота или пса офлайн, а на общем сервере отправляйте друзьям письма.');
    page('', t('Petty — Free desktop pet for Windows 11 | Pikatoise', 'Petty — питомец на рабочий стол Windows 11 | Pikatoise'), intro, `
        <section class="hero"><div><small>${release} · MIT</small>
        <h1>${t('A little company on your desktop', 'Маленький друг на рабочем столе')}</h1>
        <p>${intro}</p>${button} <a href="${root}download/">${t('Setup guide', 'Как запустить')}</a>
        <aside>${requirements}</aside></div>${scene}</section>
        <section><h2>${t('A day with Petty', 'День с Petty')}</h2>
        <p>${t('One pet lives on your primary monitor, behind your open windows. Here are five moments from its day.', 'На основном мониторе за открытыми окнами живёт один питомец. Вот пять моментов из его дня.')}</p>
        <details open><summary>${t('Show or hide animation', 'Показать или скрыть анимацию')}</summary>
        <img class="demo" src="/Petty/desktop-life.gif" alt="${t('Running, sleeping, eating, playing and petting', 'Бег, сон, еда, игра и поглаживание')}"></details></section>
        <div class="tiles">${[
            ['customization/', 'siamese', t('Meet all 24 breeds', 'Знакомьтесь с 24 породами')],
            ['features/', 'beagle', t('Earn your first greeting', 'Как заслужить приветствие')],
            ['friends/', 'maine-coon', t('Send a friend a letter', 'Как отправить письмо другу')]
        ].map(([slug, breed, label]) => `<a href="${root + slug}"><img src="/Petty/breeds/${breed}.png" alt="">${label} ↗</a>`).join('')}</div>`);

    page('download/', t('Download Petty for Windows 11 | Petty', 'Скачать Petty для Windows 11 | Petty'),
        t('Get the free Windows x64 executable from GitHub Releases. Petty has no separate installer and needs no administrator rights to run.',
            'Скачайте бесплатную версию для Windows x64 из GitHub Releases. Самому Petty не нужны отдельный установщик и права администратора.'), `
        ${button} &nbsp; ${release}
        <ol><li>${requirements}. ${t('Install the Desktop Runtime before opening Petty.', 'Перед запуском установите именно Desktop Runtime.')}</li>
        <li>${t('Save Petty.exe in a permanent folder and double-click it.', 'Сохраните Petty.exe в постоянную папку и запустите двойным щелчком.')}</li>
        <li>${t('Finish or skip the tutorial, then choose a breed, coat and name.', 'Пройдите или пропустите обучение, выберите породу, окрас и имя.')}</li></ol>
        <h2>${t('Updating Petty', 'Как обновить Petty')}</h2>
        <p>${t('Exit from the system tray, replace Petty.exe and keep your save folder. Launch the new file once if you moved it.', 'Выйдите через трей, замените Petty.exe и сохраните папку с данными. Если перенесли файл, запустите его один раз из новой папки.')}</p>
        <a href="${repo}/releases">${t('All releases and changes', 'Все версии и изменения')} ↗</a>`);

    page('features/', t('How to care for your desktop pet | Petty', 'Как ухаживать за питомцем | Petty'),
        t('Petty brings Tamagotchi-style care to Windows. Feed your pet, play ball and build a bond one day at a time.',
            'Уход за питомцем в Petty напоминает тамагочи. Кормите кота или пса, играйте в мяч и укрепляйте привязанность каждый день.'), `
        <img class="shot" src="/Petty/settings.png" alt="${t('Bond in Settings', 'Привязанность в настройках')}">
        <h2>${t('Food and play', 'Еда и игры')}</h2>
        <p>${t('Click the bowl to add 25 units of food, up to 100. Hover over your pet to play or pet it. You can stroke a sleeping pet, but play waits until it wakes up.',
            'Нажмите на миску, чтобы добавить 25 единиц еды, максимум 100. Наведите курсор на питомца, чтобы погладить его или поиграть. Спящего можно погладить, а для игры дождитесь пробуждения.')}</p>
        <h2>${t('Greetings and names', 'Приветствие и имя')}</h2>
        <p>${t('The first completed game, petting session or nourishing meal each day earns one point. At 5 points a well-fed pet can greet you at launch. At 9 you can rename it in Settings.',
            'Первая за день завершённая игра, поглаживание или еда, повысившая сытость, дают один балл. С 5 баллов сытый питомец может встречать вас при запуске. С 9 можно сменить имя в настройках.')}</p>`);

    const gallery = readBreeds(t('README.md', 'README.ru.md'));
    if (gallery.length !== breeds.length || gallery.some(([, file], i) => file !== breeds[i][1])) {
        throw Error('Breed tables must match');
    }
    page('customization/', t('24 cat and dog breeds | Petty', '24 породы кошек и собак | Petty'),
        t('Choose one of 11 cat breeds or 13 dog breeds. Each has five coats for 120 looks. Replacing your pet deletes its local save and backup.',
            'Выберите одну из 11 пород кошек и 13 пород собак. У каждой по пять окрасов, всего 120 вариантов. Замена питомца удалит его сохранение и резервную копию.'), `
        <div class="gallery">${gallery.map(([, file, name]) =>
            `<figure><img src="/Petty/breeds/${file}" alt=""><figcaption>${name.trim()}</figcaption></figure>`).join('')}</div>`);

    page('friends/', t('Send letters with your desktop pet | Petty', 'Как отправлять письма с питомцем | Petty'),
        t('Your cat or dog visits a friend’s desktop to deliver a letter. Both players need accounts on the same compatible Petty server.',
            'Ваш кот или пёс приходит на рабочий стол друга с письмом. Обоим нужны аккаунты на одном совместимом сервере Petty.'), `
        <h2>${t('Connect to a server', 'Подключение к серверу')}</h2>
        <p>${t('Ask the server operator for the HTTPS address. In PowerShell, open the folder with Petty.exe, replace the example address below and run both lines after exiting Petty.',
            'Узнайте HTTPS-адрес у владельца сервера. Выйдите из Petty, откройте PowerShell в папке с Petty.exe, замените адрес в примере и выполните обе строки.')}</p>
        <pre>$env:PETTY_SERVER_URL = 'https://petty.example.org'
.\Petty.exe</pre>
        <a href="${repo}/blob/master/docs/deployment.md">${t('Host your own server', 'Как запустить свой сервер')} ↗</a>
        <h2>${t('Your first delivery', 'Первая доставка')}</h2>
        <p>${t('Sign in under Network, add a friend by login and wait for acceptance. Hover over your pet and choose Write a letter. You can send up to ten unread letters per friend.',
            'Войдите в разделе «Сеть», добавьте друга по логину и дождитесь подтверждения. Наведите курсор на питомца и выберите «Написать письмо». У каждого друга может быть до десяти непрочитанных писем от вас.')}</p>
        <img class="shot" src="/Petty/incoming-letter.png" alt="${t('Incoming letter from Maple', 'Входящее письмо от Maple')}">`);

    const questions = [
        t(['Is Petty free?', 'Yes. The source code is available under the MIT license. You can play offline without an account.'],
            ['Petty бесплатный?', 'Да. Исходный код открыт под лицензией MIT. Для игры офлайн аккаунт не нужен.']),
        t(['Does Petty support Windows 10?', 'Windows 11 x64 is the target. Windows 10 support is best effort. Install the x64 .NET 10 Desktop Runtime.'],
            ['Подойдёт Windows 10?', 'Основная платформа — Windows 11 x64. Работа в Windows 10 не гарантирована. Установите .NET 10 Desktop Runtime x64.']),
        t(['Will my pet get hungry while I am away?', 'Needs pause when Petty is closed or the PC sleeps. Your bond still drops one point per full day without care.'],
            ['Питомец проголодается, пока меня нет?', 'Потребности не меняются, пока приложение закрыто или компьютер спит. Привязанность снижается на балл за каждый полный день без заботы.']),
        t(['Where is my save?', 'Petty stores local saves and preferences in %LOCALAPPDATA%\\Petty by default. Friends and letters stay on the server.'],
            ['Где сохранение?', 'По умолчанию сохранения и настройки лежат в %LOCALAPPDATA%\\Petty. Список друзей и письма хранятся на сервере.']),
        t(['How do I stop automatic startup?', 'Open Settings from the system tray and disable autostart. Use Exit in the tray to close Petty.'],
            ['Как отключить автозапуск?', 'Откройте настройки через значок в трее и отключите автозапуск. Чтобы закрыть Petty, выберите выход в трее.'])
    ];
    page('faq/', t('Petty FAQ | Windows desktop pet', 'Вопросы о Petty | Питомец для Windows'),
        t('System requirements, offline care, local saves and startup settings.', 'Системные требования, уход офлайн, сохранения и автозапуск.'),
        questions.map(([q, a]) => `<h2>${q}</h2><p>${a}</p>`).join(''));
}

for (const [url, html] of pages) {
    for (const [, link] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
        const target = new URL(link, url).href;
        if (target.startsWith(base) && !pages.has(target) && !existsSync(out + target.slice(base.length))) {
            throw Error('Broken link on ' + url + ': ' + target);
        }
    }
    const folder = resolve(out, url.slice(base.length));
    mkdirSync(folder, { recursive: true });
    writeFileSync(folder + '/index.html', html + '\n');
}
writeFileSync(out + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...pages.keys()].map(url => `    <url><loc>${url}</loc></url>`).join('\n')}
</urlset>
`);
writeFileSync(out + 'robots.txt', `User-agent: *
Allow: /Petty/
Sitemap: ${base}sitemap.xml
`);
writeFileSync(out + 'llms.txt', `# Petty by Pikatoise

> Free MIT-licensed Windows 11 x64 desktop pet. Raise one cat or dog offline. Friends and letters require a shared Petty server.

## Project

- [Source and setup](${repo})
- [Release ${tag}](${repo}/releases/tag/${tag})

## Guides

${[...pages].map(([url, html]) => `- [${html.match(/<title>(.*?)<\/title>/)[1]}](${url})`).join('\n')}
`);
console.log('Built', pages.size, 'pages for', tag);
