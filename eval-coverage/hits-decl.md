# Coverage eval — decl

Repos: uku/Unblock-Youku (via `"\"node\": \"18.x\"" filename:package.json`), buttplugio/awesome-buttplug (via `NODE_VERSION filename:netlify.toml`), PHPAuth/PHPAuth (via `"\"php\": \"^7.4\"" filename:composer.json`), typesense/showcase-recipe-search (via `"ruby \"2.7" filename:Gemfile`), fixie-ai/ai-jsx (via `"\"node\": \"18.x\"" filename:package.json`)

New hits in this family: 5

- `uku/Unblock-Youku:package.json:5` — Node.js 18 [eol]
  Node.js 18 reached end of life on 2025-04-30: no security fixes since. Move to 26.

```
   2:   "name": "unblock-youku-dev-cli",
   3:   "license": "AGPL-3.0",
   4:   "engines": {
>> 5:     "node": "18.x",
   6:     "npm": "8.x"
   7:   },
   8:   "scripts": {
```

- `buttplugio/awesome-buttplug:netlify.toml:9` — Node.js 22 [eol]
  Node.js 22 reaches end of life on 2027-04-30 (146 days): no more security fixes. Move to 26.

```
   6:   publish = "dist"
   7: 
   8: [build.environment]
>> 9:   NODE_VERSION = "22"
   10: 
   11: # apps.buttplug.io is a domain alias on this site; without this it serves a full
   12: # duplicate copy that search engines index separately.
```

- `PHPAuth/PHPAuth:composer.json:13` — PHP 7.4 [eol]
  PHP 7.4 reached end of life on 2022-11-28: no security fixes since. Move to 8.6.

```
   10:     "homepage": "https://phpauth.github.io/PHPAuth/",
   11:     "license": "MIT",
   12:     "require": {
>> 13:         "php": "^7.4",
   14:         "ext-pdo": "*",
   15:         "ext-mbstring": "*",
   16:         "ext-json": "*"
```

- `typesense/showcase-recipe-search:Gemfile:3` — Ruby 2.7 [eol]
  Ruby 2.7 reached end of life on 2023-03-31: no security fixes since. Move to 4.0.

```
   1: # frozen_string_literal: true
   2: 
>> 3: ruby "2.7.2"
   4: 
   5: source 'https://rubygems.org'
   6: git_source(:github) { |repo| "https://github.com/#{repo}.git" }
```

- `fixie-ai/ai-jsx:package.json:40` — Node.js 18 [eol]
  Node.js 18 reached end of life on 2025-04-30: no security fixes since. Move to 26.

```
   37:   ],
   38:   "packageManager": "yarn@3.6.0",
   39:   "engines": {
>> 40:     "node": "18.x"
   41:   }
   42: }
   43: 
```

## Found incidentally (in java repos)

- `Minds/mobile-native:Gemfile:4` — Ruby 2.7 [eol]
  Ruby 2.7 reached end of life on 2023-03-31: no security fixes since. Move to 4.0.

```
   1: source 'https://rubygems.org'
   2: 
   3: # You may use http://rbenv.org/ or https://rvm.io/ to install and use this version
>> 4: ruby '2.7.5'
   5: 
   6: gem 'cocoapods', '~> 1.14', '>= 1.14.3'
   7: 
```
