# Coverage eval — runners

Repos: El-Potato-Slayer/the-next-web-clone (via `"runs-on: ubuntu-18.04" path:.github/workflows`), cocos2d/cocos2d-x (via `"runs-on: macos-11" path:.github/workflows`), casadi/casadi (via `"runs-on: windows-2016" path:.github/workflows`), mysqljs/mysql (via `"runs-on: ubuntu-18.04" path:.github/workflows`), openscad/openscad (via `"runs-on: macos-11" path:.github/workflows`)

New hits in this family: 6

- `cocos2d/cocos2d-x:.github/workflows/main.yml:16` — runs-on: ubuntu-18.04 [breaks]
  The ubuntu-18.04 runner was retired on 2023-04-03; jobs on it never start. Use ubuntu-24.04.

```
   13: 
   14: jobs:
   15:   ubuntu-18_04:
>> 16:     runs-on: ubuntu-18.04
   17:     steps:
   18:       - uses: actions/checkout@v2
   19:         with:
```

- `cocos2d/cocos2d-x:.github/workflows/main.yml:58` — runs-on: macos-10.15 [breaks]
  The macos-10.15 runner was retired on 2022-12-01; jobs on it never start. Use macos-latest.

```
   55:       - run: cmake --build b
   56: 
   57:   macos-10_15:
>> 58:     runs-on: macos-10.15
   59:     steps:
   60:       - uses: actions/checkout@v2
   61:         with:
```

- `cocos2d/cocos2d-x:.github/workflows/main.yml:68` — runs-on: macos-11 [breaks]
  The macos-11 runner was retired on 2024-06-28; jobs on it never start. Use macos-latest.

```
   65:       - run: cmake --build b
   66: 
   67:   macos-11:
>> 68:     runs-on: macos-11
   69:     steps:
   70:       - uses: actions/checkout@v2
   71:         with:
```

- `cocos2d/cocos2d-x:.github/workflows/main.yml:78` — runs-on: macos-10.15 [breaks]
  The macos-10.15 runner was retired on 2022-12-01; jobs on it never start. Use macos-latest.

```
   75:       - run: cmake --build b 
   76: 
   77:   macos-10_15_ios:
>> 78:     runs-on: macos-10.15
   79:     steps:
   80:       - uses: actions/checkout@v2
   81:         with:
```

- `cocos2d/cocos2d-x:.github/workflows/main.yml:88` — runs-on: macos-11 [breaks]
  The macos-11 runner was retired on 2024-06-28; jobs on it never start. Use macos-latest.

```
   85:       - run: cmake --build b --config Release --target cpp-tests -- -quiet
   86: 
   87:   macos-11_ios:
>> 88:     runs-on: macos-11
   89:     steps:
   90:       - uses: actions/checkout@v2
   91:         with:
```

- `mysqljs/mysql:.github/workflows/ci.yml:9` — runs-on: ubuntu-18.04 [breaks]
  The ubuntu-18.04 runner was retired on 2023-04-03; jobs on it never start. Use ubuntu-24.04.

```
   6: 
   7: jobs:
   8:   test:
>> 9:     runs-on: ubuntu-18.04
   10:     strategy:
   11:       fail-fast: false
   12:       matrix:
```
