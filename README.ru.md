<p align="center"><a href="README.md">English</a> | <strong>Русский</strong></p>
<h1 align="center"><img src="assets/sprites/tray-cat.png" width="48" alt=""> Petty</h1>
<p align="center">Бесплатный питомец для рабочего стола Windows 11 с открытым исходным кодом. Растите пиксельного кота или пса офлайн.</p>
<p align="center"><a href="https://pikatoise.github.io/Petty/ru/">Сайт Petty</a> · <a href="#частые-вопросы">Частые вопросы</a></p>
<p align="center"><a href="https://github.com/Pikatoise/Petty/releases/latest/download/Petty.exe"><img src="https://img.shields.io/badge/%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C-Petty.exe-644780?style=for-the-badge" alt="Скачать Petty.exe"></a></p>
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

В Petty один кот или пёс живёт на основном мониторе. Он гуляет и отдыхает позади обычных окон, а настройки открываются через значок в трее. За питомцем можно ухаживать офлайн. Если вы с другом подключитесь к одному совместимому серверу Petty, его питомец сможет прийти на ваш рабочий стол с письмом.

## Возможности

- Выберите одну из 24 пород и один из пяти окрасов. Всего 120 вариантов. Питомец бегает, дремлет, ест и играет с мячиком.
- Ежедневная забота укрепляет привязанность. С **5 баллов** сытый питомец может встречать вас один раз за запуск. При **9 баллах** можно сменить имя.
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
| <img src="assets/readme/breeds/ragdoll.png" width="72" alt=""><br>Рэгдолл | <img src="assets/readme/breeds/french-bulldog.png" width="72" alt=""><br>Французский бульдог |
| <img src="assets/readme/breeds/exotic.png" width="72" alt=""><br>Экзотическая короткошёрстная | <img src="assets/readme/breeds/labrador-retriever.png" width="72" alt=""><br>Лабрадор-ретривер |
| <img src="assets/readme/breeds/devon-rex.png" width="72" alt=""><br>Девон-рекс | <img src="assets/readme/breeds/golden-retriever.png" width="72" alt=""><br>Золотистый ретривер |
| <img src="assets/readme/breeds/abyssinian.png" width="72" alt=""><br>Абиссинская | <img src="assets/readme/breeds/german-shepherd.png" width="72" alt=""><br>Немецкая овчарка |
| <img src="assets/readme/breeds/siberian.png" width="72" alt=""><br>Сибирская | <img src="assets/readme/breeds/poodle.png" width="72" alt=""><br>Пудель |
| <img src="assets/readme/breeds/american-shorthair.png" width="72" alt=""><br>Американская короткошёрстная | <img src="assets/readme/breeds/beagle.png" width="72" alt=""><br>Бигль |
| <img src="assets/readme/breeds/russian-blue.png" width="72" alt=""><br>Русская голубая | <img src="assets/readme/breeds/rottweiler.png" width="72" alt=""><br>Ротвейлер |
| — | <img src="assets/readme/breeds/german-shorthaired-pointer.png" width="72" alt=""><br>Курцхаар |
| — | <img src="assets/readme/breeds/bulldog.png" width="72" alt=""><br>Английский бульдог |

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

<details>
<summary>Интерфейс Pocket</summary>

| Pocket | Предпросмотр |
| :---: | :---: |
| <img src="assets/readme/tutorial.png" width="320" alt="Знакомство с питомцем"><br>Знакомство с питомцем | <img src="assets/readme/create-pet.png" width="320" alt="Выбор окраса и имени"><br>Выбор окраса и имени |
| <img src="assets/readme/settings.png" width="320" alt="Уровень привязанности"><br>Уровень привязанности | <img src="assets/readme/tray.png" width="320" alt="Меню в трее"><br>Меню в трее |
| <img src="assets/readme/login.png" width="320" alt="Вход и регистрация"><br>Вход и регистрация | <img src="assets/readme/friends.png" width="320" alt="Друзья и заявки"><br>Друзья и заявки |
| <img src="assets/readme/write-letter.png" width="320" alt="Новое письмо"><br>Новое письмо | <img src="assets/readme/incoming-letter.png" width="320" alt="Письма от гостя"><br>Письма от гостя |
| <img src="assets/readme/history.png" width="320" alt="История переписки"><br>История переписки | <img src="assets/readme/actions.png" width="180" alt="Игры, ласка и письма"><br>Игры, ласка и письма |

</details>

## Быстрый старт

### Запуск опубликованной версии

1. Установите [.NET 10 Desktop Runtime x64](https://dotnet.microsoft.com/download/dotnet/10.0) на Windows 11 x64. Поддержка Windows 10 предоставляется по возможности.
2. Скачайте `Petty.exe` из [последнего релиза](https://github.com/Pikatoise/Petty/releases/latest) и запустите из выбранной папки. Изображения и лицензионные уведомления встроены в EXE, отдельный установщик Petty и права администратора не нужны.
3. Пройдите или пропустите обучение, затем выберите вид, породу, окрас и имя питомца.

Для игры по сети с новыми породами обновите сервер до версии 2.1.0. Для локальной игры аккаунт не нужен.

### Сборка клиента из исходников

Установите .NET 10 SDK и выполните команды в PowerShell из корня репозитория.

```powershell
dotnet build Petty.Desktop.slnx -c Release
dotnet run --project src/Petty.App -c Release --no-build
```

Перед запуском сборки закройте работающий Petty через трей. В сеансе Windows может работать один экземпляр Petty.

## Конфигурация

- **Локальные данные.** Petty хранит сохранения и настройки в `%LOCALAPPDATA%\Petty`. Автозапуск включается после первого успешного запуска, его можно отключить в настройках.
- **Отдельное сохранение.** Запустите `Petty.exe --data-dir .\PettyData` из папки с правом записи. При таком запуске автозапуск не настраивается, а данные входа остаются на исходном компьютере.
- **Онлайн.** Перед запуском Petty задайте `PETTY_SERVER_URL` с адресом совместимого сервера. Для размещённого сервера используйте HTTPS. Для локальной разработки клиент также принимает HTTP на loopback-адресе. См. [параметры подключения](docs/desktop-online.md) и [развёртывание сервера](docs/deployment.md).
- **Данные аккаунта.** Аккаунты, дружба и письма хранятся на сервере. Windows защищает локальные токены сессии. Для регистрации нужны логин и пароль, без электронной почты. Восстановление пароля недоступно, новый вход завершает предыдущий сеанс.

## Использование

- За первую за день игру, поглаживание или еду, повысившую сытость, питомец получает один балл. Каждый полный день без заботы отнимает балл, даже если Petty закрыта.
- Наведите курсор на питомца и выберите **Играть** или **Погладить**. Гладить можно и во время сна, а играть — после пробуждения.
- Нажмите на миску, чтобы добавить 25 единиц корма. Она вмещает до 100 единиц. Миску можно перетащить, когда питомец не ест и корм не насыпается.
- Откройте настройки через трей, чтобы переименовать питомца при 9 баллах или заменить его, сменить язык или повторить обучение. После закрытия настроек Petty продолжит работать. Выберите **Выйти** в трее, чтобы сохранить состояние и закрыть приложение.
- При подключённом сервере откройте **Сеть**, зарегистрируйтесь или войдите и добавьте другого пользователя по логину. Выберите **Написать письмо** в меню питомца. Почтальон ждёт, пока вы прочитаете все письма текущего визита и закроете окно. Каждому другу можно отправить до десяти непрочитанных писем.
- Сохраняйте изменения на каждой вкладке отдельно. При закрытии окна несохранённые правки пропадут. Замена питомца удаляет его сохранение и резервную копию.

<details>
<summary>Перенос, обновление и удаление Petty</summary>

- После переноса запустите EXE один раз, чтобы обновить путь, если включён автозапуск.
- Для обновления выйдите через трей и замените `Petty.exe`. Оставьте отдельную папку сохранений на месте.
- Для удаления отключите автозапуск в настройках, выйдите из Petty и удалите EXE. Удаление папки сохранений удалит локального питомца и настройки. Серверные данные останутся на сервере.

</details>

## Частые вопросы

**Нужно ли устанавливать Petty?** Установите .NET 10 Desktop Runtime x64 и запустите один файл `Petty.exe`. Подробнее в [инструкции для Windows](https://pikatoise.github.io/Petty/ru/download/).

**Нужен ли аккаунт?** Только для [друзей и писем](https://pikatoise.github.io/Petty/ru/friends/). Кормить питомца, играть с ним и укреплять привязанность можно офлайн.

**Где хранится сохранение?** По умолчанию в папке `%LOCALAPPDATA%\Petty`. Оставьте её на месте при обновлении программы.

## Документация

- [Разработка клиента](docs/desktop-development.md) · [Проверки](docs/desktop-validation.md) · [Настройка сети](docs/desktop-online.md)
- [Сервер и тесты](docs/backend-development.md) · [Аккаунты](docs/accounts-api.md) · [Друзья](docs/friends-api.md) · [Письма](docs/letters-api.md) · [Почта](docs/mailbox-realtime.md)
- [Развёртывание сервера, резервное копирование и CI](docs/deployment.md)
- [Локальный сценарий приёмки онлайн-функций](docs/online-acceptance.md)
- [Формат спрайтов и генерация ассетов](docs/sprites.md)

## Лицензия

Petty распространяется по [лицензии MIT](LICENSE.txt). Встроенные спрайты питомцев — оригинальные изображения, созданные генератором из репозитория. В настройках релизной версии доступны лицензия MIT библиотеки WPF UI и уведомления о её зависимостях, включая условия использования Segoe Fluent Icons.
В приложение также входят значки [Pixelarticons](src/Petty.App/Resources/Icons/Pixelarticons-LICENSE.txt).

<p align="center"><a href="https://github.com/Pikatoise"><img src="https://avatars.githubusercontent.com/u/89105378?v=4" width="48" alt="Pikatoise"></a></p>
<p align="center"><strong>Pikatoise</strong> · <a href="https://github.com/Pikatoise">GitHub</a></p>
