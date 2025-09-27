# Amazing Automata - Automated Project Deployment System

🚀 **Система автоматического определения типов проектов и их развертывания на удаленных серверах.**
Хакатон DDoS-Guard

Автоматически анализирует структуру проектов, генерирует скрипты сборки и развертывает приложения через SSH с поддержкой Docker, Docker Compose, Prisma миграций и множества других технологий.

## Поддерживаемые языки и технологии

1. **Docker** - приоритет 1
   - Dockerfile
   - *.dockerfile

2. **Java** - приоритет 2
   - Maven: pom.xml
   - Gradle: build.gradle, build.gradle.kts
   - Ant: build.xml
   - Java файлы: *.java
   - JAR файлы: *.jar

3. **Python** - приоритет 3
   - pip: requirements.txt
   - Poetry: pyproject.toml
   - Pipenv: Pipfile
   - Conda: environment.yml, conda.yml
   - Setuptools: setup.py
   - Python файлы: *.py
   - Jupyter: *.ipynb

4. **Node.js** - приоритет 4
   - npm: package.json, package-lock.json
   - yarn: yarn.lock
   - pnpm: pnpm-lock.yaml
   - JavaScript: *.js
   - TypeScript: *.ts, tsconfig.json

5. **Go** - приоритет 5
   - Go Modules: go.mod, go.sum
   - Dep: Gopkg.toml, Gopkg.lock
   - Glide: glide.yaml, glide.lock
   - Go файлы: *.go

6. **C++** - приоритет 6
   - CMake: CMakeLists.txt
   - Make: Makefile, makefile
   - Autotools: configure.ac, configure.in
   - Meson: meson.build
   - SCons: SConstruct, SConscript
   - Visual Studio: *.vcxproj, *.sln
   - OpenSSL: Configure
   - C++ файлы: *.cpp, *.cxx, *.cc
   - C++ заголовки: *.hpp, *.hxx, *.hh
   - C файлы: *.c

## 🎯 Ключевые возможности

### ✨ **Автоматическое развертывание**
- 🔗 **SSH развертывание** - Автоматическое подключение и развертывание на удаленных серверах
- 🐳 **Docker поддержка** - Автоматическое создание Dockerfile и docker-compose.yml
- 📦 **Умная загрузка файлов** - Исключение служебных папок (.next, node_modules, .git)

### 🛠 **Интеллектуальная сборка**
- 🎯 **Автоопределение команд** - Динамическое определение команд сборки для каждого типа проекта
- 📋 **Fallback стратегии** - Альтернативные команды при ошибках

### 🔧 **Системные зависимости**
- ☕ **Java** - Автоматическая установка OpenJDK 17/21
- 📦 **Node.js** - Поддержка npm, yarn, pnpm
- 🐍 **Python** - Поддержка pip, poetry, conda
- 🐹 **Go** - Поддержка go modules
- 🔨 **C++** - Поддержка CMake, Make

## 🚀 Быстрый старт

### Установка

```bash
# Клонируйте репозиторий
git clone <repository-url>
cd amazing-automata

# Установите зависимости
npm install

# Соберите проект
npm run build
```

### Использование

```bash
# Базовый анализ проектов
node dist/app.js /path/to/projects

# Анализ с автоматическим развертыванием
node dist/app.js /path/to/projects --deploy
```

### Аргументы

- `--deploy` - Развернуть проекты на сервере через SSH

### Примеры

```bash
# Анализ Node.js проекта
node dist/app.js /path/to/nextjs-app

# Развертывание Java микросервисов
node dist/app.js /path/to/microservices --deploy

# Развертывание сложного Maven проекта (Keycloak)
node dist/app.js /path/to/keycloak-main --deploy
```

### ⚙️ Настройка развертывания

1. **Скопируйте шаблон конфигурации:**
   ```bash
   cp config.example .env
   ```

2. **Настройте переменные окружения:**
   ```bash
   # SSH настройки
   SSH_HOST=your-server.com
   SSH_USER=deploy
   SSH_PASSWORD=password
   SSH_PORT=22
   
   # Пути на сервере
   DEPLOY_PATH=/opt/microservices
   BACKUP_PATH=/opt/backups
   LOG_PATH=/var/log/deployments
   ```



## 🔄 Принцип работы

### 1. **Анализ и детекция**
- 🔍 **Сканирование** - Рекурсивный анализ директории (максимум 2 уровня вложенности)
- 🎯 **Детекция типов** - Определение типа проекта по приоритету (Docker → Java → Python → Node.js → Go → C++)
- 📁 **Группировка** - Объединение связанных папок в проекты
- 🏗 **Стратегия сборки** - Выбор оптимальной стратегии для каждого типа проекта

### 2. **Генерация скриптов**
- 📝 **Очистка** - Удаление старых скриптов из `build-scripts/`
- 🔨 **Скрипты сборки** - Создание индивидуальных скриптов для каждого проекта
- 🐳 **Docker файлы** - Автоматическое создание Dockerfile и docker-compose.yml
- 📋 **Makefile** - Генерация универсального Makefile для управления

### 3. **Развертывание (--deploy)**
- 🔗 **SSH подключение** - Безопасное подключение к удаленному серверу
- 📦 **Загрузка файлов** - SFTP загрузка с исключением служебных папок
- 🛠 **Установка зависимостей** - Автоматическая установка системных зависимостей
- ⚡ **Выполнение команд** - Последовательное выполнение команд сборки и запуска
- 📊 **Мониторинг** - Отслеживание прогресса и обработка ошибок

## 📁 Генерируемые файлы

После анализа создаются следующие файлы в папке `./build-scripts`:

- **📋 Makefile** - основной файл для сборки всех проектов
- **🐳 docker-compose.yml** - для Docker проектов
- **🔨 build-{project-name}.sh** - индивидуальные скрипты сборки для каждого проекта
- **📄 Dockerfile** - автоматически создаваемые Dockerfile для проектов без локальных образов

## 🛠 Команды Makefile

```bash
# Основные команды
make help          # Показать все доступные команды
make build         # Собрать все проекты
make deploy        # Развернуть все проекты
make clean         # Очистить все проекты
make all           # Собрать и развернуть все проекты

# Команды для конкретных проектов
make {project-name}-build   # Собрать конкретный проект
make {project-name}-deploy  # Развернуть конкретный проект
make {project-name}-clean   # Очистить конкретный проект

# Docker команды
make docker-build  # Собрать Docker образы
make docker-up     # Запустить Docker Compose
make docker-down   # Остановить Docker Compose
```