# Coverage eval — dotnet

Repos: nightroman/Invoke-Build (via `"<TargetFramework>net6.0</TargetFramework>" extension:csproj`), microsoft/infersharp (via `"FROM mcr.microsoft.com/dotnet/sdk:6.0" filename:Dockerfile`), pardeike/Harmony (via `"dotnet-version: 6.0" path:.github/workflows`), nukata/lisp-in-cs (via `"<TargetFramework>net6.0</TargetFramework>" extension:csproj`), ixre/cms (via `"FROM mcr.microsoft.com/dotnet/sdk:6.0" filename:Dockerfile`)

New hits in this family: 21 (showing seeded random sample of 15, seed=42)

- `pardeike/Harmony:Directory.Build.props:25` — .NET 3.1 [eol]
  .NET 3.1 reached end of life on 2022-12-13: no security fixes since. Move to 11.

```
   22: 	</PropertyGroup>
   23: 
   24: 	<PropertyGroup Label="Build Configuration">
>> 25: 		<TargetFrameworks>net35;net452;net472;net48;netcoreapp3.0;netcoreapp3.1;net5.0;net6.0;net7.0;net8.0;net9.0;net10.0</TargetFrameworks>
   26: 		<AllowUnsafeBlocks>true</AllowUnsafeBlocks>
   27: 		<LangVersion>preview</LangVersion>
   28: 		<CheckEolTargetFramework>false</CheckEolTargetFramework>
```

- `pardeike/Harmony:Directory.Build.props:25` — .NET 9 [eol]
  .NET 9 reached end of life on 2026-11-10: no security fixes since. Move to 11.

```
   22: 	</PropertyGroup>
   23: 
   24: 	<PropertyGroup Label="Build Configuration">
>> 25: 		<TargetFrameworks>net35;net452;net472;net48;netcoreapp3.0;netcoreapp3.1;net5.0;net6.0;net7.0;net8.0;net9.0;net10.0</TargetFrameworks>
   26: 		<AllowUnsafeBlocks>true</AllowUnsafeBlocks>
   27: 		<LangVersion>preview</LangVersion>
   28: 		<CheckEolTargetFramework>false</CheckEolTargetFramework>
```

- `nightroman/Invoke-Build:ib/ib.csproj:4` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   1: <Project Sdk="Microsoft.NET.Sdk">
   2:   <PropertyGroup>
   3:     <OutputType>Exe</OutputType>
>> 4:     <TargetFramework>net6.0</TargetFramework>
   5:     <NoWarn>NU5110,NU5111</NoWarn>
   6:     <TreatWarningsAsErrors>true</TreatWarningsAsErrors>
   7:   </PropertyGroup>
```

- `pardeike/Harmony:.github/workflows/docs.yml:34` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   31:       - name: Setup .NET
   32:         uses: actions/setup-dotnet@v6
   33:         with:
>> 34:           dotnet-version: 6.0.x
   35:       - name: Install DocFX
   36:         run: dotnet tool install -g docfx
   37:       - name: Build Library
```

- `ixre/cms:Dockerfile:11` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   8: 
   9: 
   10: 
>> 11: FROM mcr.microsoft.com/dotnet/sdk:6.0-alpine AS build-env
   12: ENV RELEASE_DIR=/app/out/release
   13: # 在Linux上启动GDI+
   14: #ENV DOTNET_System_Drawing_EnableUnixSupport=true
```

- `microsoft/infersharp:Cilsil/Cilsil.csproj:5` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   2: 
   3:   <PropertyGroup>
   4:     <OutputType>Exe</OutputType>
>> 5:     <TargetFramework>net6.0</TargetFramework>
   6:     <LangVersion>7.3</LangVersion>
   7:     <Platforms>AnyCPU;x64</Platforms>
   8:   </PropertyGroup>
```

- `microsoft/infersharp:Cilsil.Test/Assets/TestProject.csproj:4` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   1: ﻿<Project Sdk="Microsoft.NET.Sdk">
   2:   <PropertyGroup>
   3:     <OutputType>Exe</OutputType>
>> 4:     <TargetFramework>net6.0</TargetFramework>
   5:     <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
   6:     <GenerateAssemblyInfo>false</GenerateAssemblyInfo>
   7:   </PropertyGroup>
```

- `pardeike/Harmony:Directory.Build.props:25` — .NET 5 [eol]
  .NET 5 reached end of life on 2022-05-10: no security fixes since. Move to 11.

```
   22: 	</PropertyGroup>
   23: 
   24: 	<PropertyGroup Label="Build Configuration">
>> 25: 		<TargetFrameworks>net35;net452;net472;net48;netcoreapp3.0;netcoreapp3.1;net5.0;net6.0;net7.0;net8.0;net9.0;net10.0</TargetFrameworks>
   26: 		<AllowUnsafeBlocks>true</AllowUnsafeBlocks>
   27: 		<LangVersion>preview</LangVersion>
   28: 		<CheckEolTargetFramework>false</CheckEolTargetFramework>
```

- `microsoft/infersharp:Examples/subproj/subproj.csproj:4` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   1: ﻿<Project Sdk="Microsoft.NET.Sdk.Web">
   2: 
   3:   <PropertyGroup>
>> 4:     <TargetFramework>net6.0</TargetFramework>
   5:     <TypeScriptCompileBlocked>true</TypeScriptCompileBlocked>
   6:     <TypeScriptToolsVersion>Latest</TypeScriptToolsVersion>
   7:     <IsPackable>false</IsPackable>
```

- `pardeike/Harmony:Directory.Build.props:25` — .NET 8 [eol]
  .NET 8 reached end of life on 2026-11-10: no security fixes since. Move to 11.

```
   22: 	</PropertyGroup>
   23: 
   24: 	<PropertyGroup Label="Build Configuration">
>> 25: 		<TargetFrameworks>net35;net452;net472;net48;netcoreapp3.0;netcoreapp3.1;net5.0;net6.0;net7.0;net8.0;net9.0;net10.0</TargetFrameworks>
   26: 		<AllowUnsafeBlocks>true</AllowUnsafeBlocks>
   27: 		<LangVersion>preview</LangVersion>
   28: 		<CheckEolTargetFramework>false</CheckEolTargetFramework>
```

- `ixre/cms:Dockerfile:37` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   34: LABEL Version=4.0
   35: 
   36: # Build runtime image
>> 37: FROM mcr.microsoft.com/dotnet/aspnet:6.0-alpine
   38: ENV CMS_RUN_ON_DOCKER=yes
   39: WORKDIR /cms
   40: COPY --from=build-env /app/out/release ./
```

- `microsoft/infersharp:Examples/proj/proj.csproj:4` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   1: ﻿<Project Sdk="Microsoft.NET.Sdk.Web">
   2: 
   3:   <PropertyGroup>
>> 4:     <TargetFramework>net6.0</TargetFramework>
   5:     <Nullable>enable</Nullable>
   6:     <ImplicitUsings>enable</ImplicitUsings>
   7:     <OutputType>Library</OutputType>
```

- `pardeike/Harmony:Directory.Build.props:25` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   22: 	</PropertyGroup>
   23: 
   24: 	<PropertyGroup Label="Build Configuration">
>> 25: 		<TargetFrameworks>net35;net452;net472;net48;netcoreapp3.0;netcoreapp3.1;net5.0;net6.0;net7.0;net8.0;net9.0;net10.0</TargetFrameworks>
   26: 		<AllowUnsafeBlocks>true</AllowUnsafeBlocks>
   27: 		<LangVersion>preview</LangVersion>
   28: 		<CheckEolTargetFramework>false</CheckEolTargetFramework>
```

- `nukata/lisp-in-cs:lisp.csproj:5` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
   2: 
   3:   <PropertyGroup>
   4:     <OutputType>Exe</OutputType>
>> 5:     <TargetFramework>net6.0</TargetFramework>
   6:     <GenerateAssemblyInfo>False</GenerateAssemblyInfo>
   7:     <Deterministic>False</Deterministic>
   8:     <EnableDefaultCompileItems>false</EnableDefaultCompileItems>
```

- `microsoft/infersharp:Dockerfile:1` — .NET 6 [eol]
  .NET 6 reached end of life on 2024-11-12: no security fixes since. Move to 11.

```
>> 1: FROM mcr.microsoft.com/dotnet/sdk:6.0-bullseye-slim AS base
   2: 
   3: FROM base AS backend
   4: # mkdir the man/man1 directory due to Debian bug #863199
```

## Found incidentally (in runners repos)

- `casadi/casadi:.github/workflows/binaries.yml:495` — .NET 8 [eol]
  .NET 8 reached end of life on 2026-11-10: no security fixes since. Move to 11.

```
   492:           ./dockcross cmake --build build --target install -v
   493:       - uses: actions/setup-dotnet@v5
   494:         with:
>> 495:           dotnet-version: '8.0.x'
   496:       - name: Build CasADi.dll
   497:         run: |
   498:           dotnet build swig/dotnet/CasADi.csproj -c Release -nologo -p:CasadiGenerated=$PWD/swig/dotnet/gen/casadi.cs -o $RUNNER_TEMP/assembly
```

- `casadi/casadi:.github/workflows/binaries.yml:566` — .NET 8 [eol]
  .NET 8 reached end of life on 2026-11-10: no security fixes since. Move to 11.

```
   563:           target: arm64
   564:       - uses: actions/setup-dotnet@v5
   565:         with:
>> 566:           dotnet-version: '8.0.x'
   567:       - uses: actions/download-artifact@v8.0.1
   568:         with:
   569:           name: casadi_source_wrapper
```

- `casadi/casadi:.github/workflows/binaries.yml:656` — .NET 8 [eol]
  .NET 8 reached end of life on 2026-11-10: no security fixes since. Move to 11.

```
   653:         if: contains(matrix.image, 'windows')
   654:       - uses: actions/setup-dotnet@v5
   655:         with:
>> 656:           dotnet-version: '8.0.x'
   657:       - uses: actions/download-artifact@v8.0.1
   658:         with:
   659:           name: ${{ matrix.artifact }}
```

- `casadi/casadi:docs/examples/csharp/Examples.csproj:8` — .NET 8 [eol]
  .NET 8 reached end of life on 2026-11-10: no security fixes since. Move to 11.

```
   5:        The native libraries casadi_dotnet and casadi must be found at run time (LD_LIBRARY_PATH / PATH). -->
   6:   <PropertyGroup>
   7:     <OutputType>Exe</OutputType>
>> 8:     <TargetFramework>net8.0</TargetFramework>
   9:     <Nullable>disable</Nullable>
   10:     <LangVersion>latest</LangVersion>
   11:     <StartupObject Condition="'$(StartupObject)' == ''">ExampleRunner</StartupObject>
```

- `casadi/casadi:swig/dotnet/CasADi.csproj:7` — .NET 8 [eol]
  .NET 8 reached end of life on 2026-11-10: no security fixes since. Move to 11.

```
   4:        The native library casadi_dotnet (and casadi) must be found at run time,
   5:        e.g. next to the application or on LD_LIBRARY_PATH / PATH. -->
   6:   <PropertyGroup>
>> 7:     <TargetFramework>net8.0</TargetFramework>
   8:     <AssemblyName>CasADi</AssemblyName>
   9:     <RootNamespace>CasADi</RootNamespace>
   10:     <Nullable>disable</Nullable>
```

- `casadi/casadi:test/dotnet/Tests.csproj:6` — .NET 8 [eol]
  .NET 8 reached end of life on 2026-11-10: no security fixes since. Move to 11.

```
   3:        test/dotnet/run.sh <build>/swig/dotnet builds against CasADi.dll there and runs them. -->
   4:   <PropertyGroup>
   5:     <OutputType>Exe</OutputType>
>> 6:     <TargetFramework>net8.0</TargetFramework>
   7:     <Nullable>disable</Nullable>
   8:     <LangVersion>latest</LangVersion>
   9:     <RootNamespace>CasADi.Tests</RootNamespace>
```
