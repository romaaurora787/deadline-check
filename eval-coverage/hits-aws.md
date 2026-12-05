# Coverage eval — aws

Repos: mapbox/nepomuk (via `"\"aws-sdk\":" filename:package.json`), stelligent/dromedary (via `"require('aws-sdk')" language:JavaScript`), aws-samples/eb-node-express-sample (via `"\"aws-sdk\":" filename:package.json`), mapbox/cfn-config (via `"require('aws-sdk')" language:JavaScript`), sakazuki/step-functions-draw.io (via `"\"aws-sdk\":" filename:package.json`)

New hits in this family: 17 (showing seeded random sample of 15, seed=42)

- `mapbox/cfn-config:test/index.test.js:2` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   1: var test = require('tape');
>> 2: var AWS = require('aws-sdk');
   3: var cfnConfig = require('..');
   4: 
   5: test('[preauth]', function(assert) {
```

- `aws-samples/eb-node-express-sample:package.json:7` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   4:   "private": true,
   5:   "dependencies": {
   6:     "ejs": "latest",
>> 7:     "aws-sdk": "latest",
   8:     "express": "latest",
   9:     "body-parser": "latest"
   10:   },
```

- `stelligent/dromedary:index.js:1` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
>> 1: var AWS  = require('aws-sdk');
   2: var lambdaExpress = require('lambda-express');
   3: 
   4: // AWS Lambda handler that direct traffic to express app.js
```

- `mapbox/cfn-config:test/actions.test.js:739` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   736: test('[actions.saveTemplate] eu-central-1', function(assert) {
   737:   var url = 'https://s3-eu-central-1.amazonaws.com/my-bucket/cirjpj94c0000s5nzc1j452o7-my-stack.template.json';
   738:   var template = fs.readFileSync(path.resolve(__dirname, 'fixtures', 'template.json'));
>> 739:   var AWS = require('aws-sdk');
   740:   var S3 = AWS.S3;
   741: 
   742:   AWS.S3 = function(params) {
```

- `mapbox/cfn-config:lib/lookup.js:1` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
>> 1: var AWS = require('aws-sdk');
   2: var error = require('fasterror');
   3: var path = require('path');
   4: var s3urls = require('s3urls');
```

- `mapbox/cfn-config:index.js:1` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
>> 1: var AWS = require('aws-sdk');
   2: 
   3: var cfnConfig = {
   4:   actions: require('./lib/actions'),
```

- `stelligent/dromedary:lib/dynamoDbPersist.js:3` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   1: 'use strict';
   2: 
>> 3: var AWS = require('aws-sdk');
   4: 
   5: // if we're running locally, use these params to create the DDB-local table
   6: var createLocalDdbTableParams = {
```

- `sakazuki/step-functions-draw.io:package.json:11` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   8:   },
   9:   "pkg": {},
   10:   "dependencies": {
>> 11:     "aws-sdk": "^2.739.0",
   12:     "carlo": "^0.9.46"
   13:   },
   14:   "devDependencies": {
```

- `sakazuki/step-functions-draw.io:carlo.js:2` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   1: const carlo = require('carlo');
>> 2: const AWS = require('aws-sdk');
   3: const fs = require('fs');
   4: 
   5: (async () => {
```

- `mapbox/cfn-config:test/actions.test.js:634` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   631: test('[actions.saveTemplate] bucket does not exist', function(assert) {
   632:   var url = 'https://s3.amazonaws.com/my-bucket/cirjpj94c0000s5nzc1j452o7-my-stack.template.json';
   633:   var template = fs.readFileSync(path.resolve(__dirname, 'fixtures', 'template.json'));
>> 634:   var AWS = require('aws-sdk');
   635:   var S3 = AWS.S3;
   636: 
   637:   AWS.S3 = function(params) {
```

- `aws-samples/eb-node-express-sample:app.js:26` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   23: 
   24: // Code to run if we're in a worker process
   25: } else {
>> 26:     const AWS = require('aws-sdk');
   27:     const express = require('express');
   28:     const bodyParser = require('body-parser');
   29: 
```

- `mapbox/cfn-config:lib/actions.js:4` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   1: var url = require('url');
   2: var crypto = require('crypto');
   3: var stream = require('stream');
>> 4: var AWS = require('aws-sdk');
   5: var cuid = require('cuid');
   6: var error = require('fasterror');
   7: var s3urls = require('s3urls');
```

- `stelligent/dromedary:package.json:43` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   40:     "yargs": "^3.19.0"
   41:   },
   42:   "dependencies": {
>> 43:     "aws-sdk": "^2.2.3",
   44:     "express": "^4.13.3",
   45:     "git-rev": "^0.2.1",
   46:     "lambda-express": "^0.1.2",
```

- `mapbox/cfn-config:lib/template.js:4` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   1: var fs = require('fs');
   2: var path = require('path');
   3: var error = require('fasterror');
>> 4: var AWS = require('aws-sdk');
   5: var s3urls = require('s3urls');
   6: 
   7: var template = module.exports = {};
```

- `mapbox/cfn-config:test/actions.test.js:714` — aws-sdk (v2) [eol]
  AWS SDK for JavaScript v2 reached end of support on 2025-09-08: no more updates or security fixes. It keeps working for now. Move to AWS SDK for JavaScript v3 (@aws-sdk/client-*).

```
   711: test('[actions.saveTemplate] cn-north-1', function(assert) {
   712:   var url = 'https://s3-cn-north-1.amazonaws.com.cn/my-bucket/cirjpj94c0000s5nzc1j452o7-my-stack.template.json';
   713:   var template = fs.readFileSync(path.resolve(__dirname, 'fixtures', 'template.json'));
>> 714:   var AWS = require('aws-sdk');
   715:   var S3 = AWS.S3;
   716: 
   717:   AWS.S3 = function(params) {
```
