<p align="center"><a href="README.md">English</a> | <strong>Русский</strong></p>
<p align="center"><img src="assets/sprites/tray-cat.png" width="64" height="64" alt="Пиксельный кот Petty"></p>
<h1 align="center">Petty</h1>
<p align="center">Пиксельный питомец, который живёт на рабочем столе Windows.</p>
<p align="center">
  <a href="https://github.com/Pikatoise/Petty/releases/latest"><img src="https://img.shields.io/github/v/release/Pikatoise/Petty?style=flat-square" alt="Последний релиз"></a>
  <a href="https://github.com/Pikatoise/Petty/actions/workflows/server-build.yml"><img src="https://img.shields.io/github/actions/workflow/status/Pikatoise/Petty/server-build.yml?branch=master&amp;style=flat-square&amp;label=Server%20CI" alt="Статус проверки сервера в CI"></a>
  <a href="LICENSE.txt"><img src="https://img.shields.io/badge/license-MIT-64748B?style=flat-square" alt="Лицензия MIT"></a>
</p>
<p align="center">
  <img src="https://img.shields.io/badge/Windows_11-x64-0078D4?style=flat-square" alt="Windows 11 x64">
  <img src="https://img.shields.io/badge/.NET-10-512BD4?style=flat-square" alt=".NET 10">
</p>
<p align="center"><a href="#быстрый-старт">Быстрый старт</a> · <a href="#использование">Использование</a> · <a href="#документация">Документация</a> · <a href="https://github.com/Pikatoise/Petty/issues">Сообщить об ошибке</a></p>

<p align="center"><img src="assets/readme/desktop-life.gif" width="900" alt="Пять анимаций Petty над панелью задач Windows: бег, сон, еда, игра и поглаживание"></p>
<p align="center"><em>Petty на рабочем столе, слева направо: бег, сон, еда, игра и поглаживание.</em></p>

## О проекте

В Petty один кот или пёс живёт на основном мониторе. Он гуляет и отдыхает позади обычных окон, а настройки открываются через значок в трее. За питомцем можно ухаживать офлайн, а совместимый сервер Petty добавляет друзей и письма.

## Возможности

- Восемь пород, по пять окрасов у каждой. Прогулки, сон, кормление, поглаживание и игры с мячиком сопровождаются пиксельной анимацией.
- Имя питомца, его потребности, количество корма и положение миски сохраняются между запусками. Потребности меняются только во время работы приложения, пока компьютер не спит.
- Интерфейс на русском и английском, повторное прохождение обучения и управление автозапуском в настройках.
- При подключении к серверу можно добавлять друзей по логину, управлять блокировками, обмениваться текстовыми письмами и просматривать историю. Питомец отправителя приходит в роли почтальона.

<details>
<summary>Доступные породы</summary>

| Кошки | Собаки |
| :---: | :---: |
| <img src="assets/readme/breeds/british-shorthair.png" width="72" alt=""><br>Британская короткошёрстная | <img src="assets/readme/breeds/cardigan-corgi.png" width="72" alt=""><br>Вельш-корги кардиган |
| <img src="assets/readme/breeds/maine-coon.png" width="72" alt=""><br>Мейн-кун | <img src="assets/readme/breeds/dachshund.png" width="72" alt=""><br>Такса |
| <img src="assets/readme/breeds/siamese.png" width="72" alt=""><br>Сиамская | <img src="assets/readme/breeds/border-collie.png" width="72" alt=""><br>Бордер-колли |
| <img src="assets/readme/breeds/persian.png" width="72" alt=""><br>Персидская | <img src="assets/readme/breeds/siberian-husky.png" width="72" alt=""><br>Сибирский хаски |

</details>

## Технологии

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://skillicons.dev/icons?i=cs,dotnet,postgres,docker&amp;theme=dark">
  <source media="(prefers-color-scheme: light)" srcset="https://skillicons.dev/icons?i=cs,dotnet,postgres,docker&amp;theme=light">
  <img src="https://skillicons.dev/icons?i=cs,dotnet,postgres,docker&amp;theme=light" alt="C#, .NET, PostgreSQL и Docker">
</picture>

## Технические решения

### Локальная симуляция и опциональный сервер

WPF-клиент отвечает за размещение окон в Windows и отрисовку. Отдельная библиотека .NET управляет поведением питомца, активным временем и локальными сохранениями. Сервер ASP.NET Core хранит аккаунты, дружбу и письма в PostgreSQL. SignalR уведомляет клиент об изменениях, а REST возвращает обновлённые данные.

## Скриншоты

<p align="center"><img src="assets/readme/create-pet.png" width="700" alt="Мастер создания Petty с мейн-куном Джунипером и выбором окраса"></p>
<p align="center"><em>Выберите породу, пролистайте окрасы и дайте питомцу имя.</em></p>

<p align="center"><img src="assets/readme/incoming-letter.png" width="640" alt="Входящие письма Petty от вымышленного пользователя maple_post, одно письмо открыто и отмечено прочитанным"></p>
<p align="center"><em>Открытое письмо отмечается прочитанным после подтверждения от сервера.</em></p>

## Быстрый старт

### Запуск опубликованной версии

1. Установите [.NET 10 Desktop Runtime x64](https://dotnet.microsoft.com/download/dotnet/10.0) на Windows 11 x64. Поддержка Windows 10 предоставляется по возможности.
2. Скачайте `Petty.exe` из [последнего релиза](https://github.com/Pikatoise/Petty/releases/latest) и запустите из выбранной папки. Изображения и лицензионные уведомления встроены в EXE, отдельный установщик Petty и права администратора не нужны.
3. Пройдите или пропустите обучение, затем выберите вид, породу, окрас и имя питомца.

Последний опубликованный релиз — [v2.0.0](https://github.com/Pikatoise/Petty/releases/tag/v2.0.0). В основной ветке также есть более свежие изменения серверной части.

### Сборка клиента из исходников

Установите .NET 10 SDK и выполните команды в PowerShell из корня репозитория.

```powershell
dotnet build Petty.Desktop.slnx -c Release
dotnet run --project src/Petty.App -c Release --no-build
```

Перед запуском сборки закройте работающий Petty через трей. В сеансе Windows может работать один экземпляр Petty.

## Конфигурация

- **Локальные данные.** Petty хранит сохранения и настройки в `%LOCALAPPDATA%\Petty`. Автозапуск включается после первого успешного запуска, его можно отключить в настройках.
- **Онлайн.** Перед запуском Petty задайте `PETTY_SERVER_URL` с адресом совместимого сервера. Для размещённого сервера используйте HTTPS. Для локальной разработки клиент также принимает HTTP на loopback-адресе. См. [параметры подключения](DEVELOPMENT.md#desktop-online-infrastructure) и [развёртывание сервера](deploy/README.md).
- **Данные аккаунта.** Аккаунты, дружба и письма хранятся на сервере. Windows защищает локальные токены сессии. Для регистрации нужны логин и пароль, без электронной почты. Восстановление пароля недоступно, новый вход завершает предыдущий сеанс.

## Использование

- Наведите курсор на питомца и выберите **Играть** или **Погладить**. Гладить можно и во время сна, а играть — после пробуждения.
- Нажмите на миску, чтобы добавить 25 единиц корма. Она вмещает до 100 единиц. Миску можно перетащить, когда питомец не ест и корм не насыпается.
- Откройте настройки через трей, чтобы переименовать или заменить питомца, сменить язык или повторить обучение. После закрытия настроек Petty продолжит работать. Выберите **Выход** в трее, чтобы сохранить состояние и закрыть приложение.
- При подключённом сервере откройте **Аккаунт и друзья**, зарегистрируйтесь или войдите и добавьте другого пользователя по логину. Выберите **Написать письмо** в меню питомца. Почтальон ждёт, пока вы прочитаете все письма текущего визита и закроете окно. Каждому другу можно отправить до десяти непрочитанных писем.

<details>
<summary>Перенос, обновление и удаление Petty</summary>

- После переноса запустите EXE один раз, чтобы обновить путь, если включён автозапуск.
- Для обновления выйдите через трей и замените `Petty.exe`. Оставьте отдельную папку сохранений на месте.
- Для удаления отключите автозапуск в настройках, выйдите из Petty и удалите EXE. Удаление папки сохранений удалит локального питомца и настройки. Серверные данные останутся на сервере.

</details>

## Документация

- [Разработка, архитектура, API и тесты](DEVELOPMENT.md)
- [Развёртывание сервера, резервное копирование и CI](deploy/README.md)
- [Локальный сценарий приёмки онлайн-функций](tests/E2E/README.md)
- [Формат спрайтов и генерация ассетов](assets/sprites/README.md)

## Лицензия

Petty распространяется по [лицензии MIT](LICENSE.txt). Встроенные спрайты питомцев — оригинальные изображения, созданные генератором из репозитория. В настройках релизной версии доступны лицензия MIT библиотеки WPF UI и уведомления о её зависимостях, включая условия использования Segoe Fluent Icons.

<p align="center"><a href="https://github.com/Pikatoise"><img src="https://avatars.githubusercontent.com/u/89105378?v=4" width="48" alt="Pikatoise"></a></p>
<p align="center"><strong>Pikatoise</strong> · <a href="https://github.com/Pikatoise">GitHub</a></p>
