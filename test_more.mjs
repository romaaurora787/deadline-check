// Run: node test_more.mjs — checks for the checks-more.js families.
import assert from "node:assert/strict";
import { scanText, scannable } from "./rules.js";

const at = (path, src) => scanText(path, src).map(h => `${h.category}|${h.id}|${h.tier}`);

// --- .NET (csproj/props, global.json, Dockerfile, workflows, .tool-versions) ---------
assert.deepEqual(at("app.csproj", "<Project><PropertyGroup><TargetFramework>net7.0</TargetFramework></PropertyGroup></Project>"),
  ["Runtimes|.NET 7|eol"]);
assert.deepEqual(at("Directory.Build.props", "<TargetFrameworks>net6.0;net10.0</TargetFrameworks>"),
  ["Runtimes|.NET 6|eol"]);
assert.deepEqual(at("app.fsproj", "<TargetFrameworks>net8.0-windows;net48;netstandard2.0;$(TFM)</TargetFrameworks>"),
  ["Runtimes|.NET 8|eol"]);
assert.deepEqual(at("app.vbproj", "<!-- <TargetFramework>net6.0</TargetFramework> -->"), []);   // commented out
assert.deepEqual(at("app.csproj", "<TargetFramework>net10.0</TargetFramework>"), []);            // supported
assert.deepEqual(at("global.json", '{\n  "sdk": {\n    "version": "6.0.400"\n  }\n}'), ["Runtimes|.NET 6|eol"]);
assert.deepEqual(at("global.json", '{\n  "version": "6.0.400"\n}'), []);                          // no "sdk" block
assert.deepEqual(at("Dockerfile", "FROM mcr.microsoft.com/dotnet/sdk:6.0 AS build"), ["Runtimes|.NET 6|eol"]);
assert.deepEqual(at("Containerfile", "FROM mcr.microsoft.com/dotnet/aspnet:8.0"), ["Runtimes|.NET 8|eol"]);
assert.deepEqual(at("Dockerfile", "# FROM mcr.microsoft.com/dotnet/sdk:6.0"), []);                // comment
assert.deepEqual(at(".github/workflows/ci.yml", "          dotnet-version: 6.0.x"), ["Runtimes|.NET 6|eol"]);
assert.deepEqual(at(".github/workflows/ci.yml", "          dotnet-version: 10.0.x"), []);
assert.deepEqual(at(".tool-versions", "dotnet 7.0.410"), ["Runtimes|.NET 7|eol"]);
assert.ok(scannable("x.csproj") && scannable("Directory.Build.props") && scannable("global.json") && scannable("Containerfile"));
console.log("more .NET ok");

// --- Go (go.mod, toolchain, setup-go) ---------------------------------------------------------
assert.deepEqual(at("go.mod", "module example.com/x\n\ngo 1.21\n"), ["Runtimes|Go 1.21|eol"]);
assert.match(scanText("go.mod", "go 1.21")[0].message, /minimum Go version/);
assert.deepEqual(at("go.mod", "go 1.27\ntoolchain go1.22\n"), ["Runtimes|Go 1.22|eol"]);
assert.deepEqual(at("go.mod", "go 1.27"), []);                                                  // supported
assert.deepEqual(at("go.mod", "// go 1.21"), []);                                                // comment
assert.deepEqual(at(".github/workflows/ci.yml", "          go-version: '1.20'"), ["Runtimes|Go 1.20|eol"]);
assert.deepEqual(at(".github/workflows/ci.yml", "          go-version: stable"), []);            // floating
assert.deepEqual(at(".github/workflows/ci.yml", "          go-version-file: go.mod"), []);       // near-miss key
assert.ok(scannable("go.mod"));
console.log("more Go ok");

// --- AWS SDK for JavaScript v2 ----------------------------------------------------------------
const PKG = '{"dependencies":{"aws-sdk":"^2.1400.0"},"peerDependencies":{"left-pad":"1.0.0"}}';
assert.deepEqual(at("package.json", PKG), ["Frameworks|aws-sdk (v2)|eol"]);
assert.deepEqual(at("package.json", '{"peerDependencies":{"aws-sdk":"^2.1.0"}}'), []);           // peer-only
assert.deepEqual(at("package.json", '{"dependencies":{"aws-sdk":"^2.1.0"}}'), ["Frameworks|aws-sdk (v2)|eol"]);
assert.deepEqual(at("a.js", 'const AWS = require("aws-sdk");'), ["Frameworks|aws-sdk (v2)|eol"]);
assert.deepEqual(at("a.ts", 'import AWS from "aws-sdk";'), ["Frameworks|aws-sdk (v2)|eol"]);
assert.deepEqual(at("a.js", 'const s3 = require("aws-sdk/clients/s3");'), ["Frameworks|aws-sdk (v2)|eol"]);
assert.deepEqual(at("a.js", 'const s3 = require("@aws-sdk/client-s3");'), []);                   // v3, near-miss
assert.deepEqual(at("a.js", 'import { S3 } from "@aws-sdk/client-s3";'), []);                    // v3 import
assert.deepEqual(at("a.js", '// const AWS = require("aws-sdk");'), []);                          // comment
assert.ok(scannable("package.json"));
console.log("more aws-sdk ok");

// --- GitHub runner labels (new retired images) -------------------------------------------------
assert.deepEqual(at(".github/workflows/ci.yml", "    runs-on: macos-11"), ["GitHub Actions|runs-on: macos-11|breaks"]);
assert.deepEqual(at(".github/workflows/ci.yml", "    runs-on: ubuntu-18.04"), ["GitHub Actions|runs-on: ubuntu-18.04|breaks"]);
assert.deepEqual(at(".github/workflows/ci.yml", "    runs-on: windows-2022"), []);
assert.deepEqual(at("app.py", "    runs-on: macos-11"), []);                                     // not a workflow file
assert.deepEqual(at(".github/workflows/ci.yml", "    runs-on: [macos-10.15]"), ["GitHub Actions|runs-on: macos-10.15|breaks"]);
assert.deepEqual(at(".github/workflows/ci.yml", "    runs-on: 'windows-2016'"), ["GitHub Actions|runs-on: windows-2016|breaks"]);
assert.deepEqual(at(".github/workflows/ci.yml", "    runs-on: ubuntu-18.04-arm-custom"), []);                   // self-hosted look-alike
assert.deepEqual(at(".github/workflows/ci.yml", "    runs-on: macos-110"), []);                                  // near miss
console.log("more runners ok");

// --- Docker OS base images ---------------------------------------------------------------------
assert.deepEqual(at("Dockerfile", "FROM debian:bullseye"), ["Base images|Debian 11 (bullseye)|eol"]);
assert.deepEqual(at("Dockerfile", "FROM ubuntu:20.04"), ["Base images|Ubuntu 20.04|eol"]);
assert.deepEqual(at("Dockerfile", "FROM ubuntu:focal"), ["Base images|Ubuntu 20.04|eol"]);
assert.deepEqual(at("Dockerfile", "FROM alpine:3.18"), ["Base images|Alpine 3.18|eol"]);
assert.deepEqual(at("Dockerfile", "FROM public.ecr.aws/amazonlinux/amazonlinux:2"), ["Base images|Amazon Linux 2|eol"]);
assert.deepEqual(at("Dockerfile", "FROM centos:7"), ["Base images|CentOS Linux 7|eol"]);
assert.deepEqual(at("Dockerfile", "FROM node:18-bullseye"), ["Runtimes|Node.js 18|eol", "Base images|Debian 11 (bullseye)|eol"]);
assert.deepEqual(at("Dockerfile", "ARG TAG=bullseye\nFROM debian:${TAG}"), ["Base images|Debian 11 (bullseye)|eol"]);
assert.deepEqual(at("Dockerfile", "FROM alpine:latest"), []);                                     // floating
assert.deepEqual(at("Dockerfile", "FROM alpine:3"), []);                                          // floating
assert.deepEqual(at("Dockerfile", "FROM debian:stable"), []);                                     // floating
assert.deepEqual(at("Dockerfile", "FROM debian:bookworm"), []);                                   // supported
assert.deepEqual(at("Dockerfile", "FROM ubuntu:24.04"), []);                                      // not in data
assert.deepEqual(at("Dockerfile", "# FROM debian:buster"), []);                                   // comment
assert.match(scanText("Dockerfile", "FROM debian:bullseye AS build\nFROM alpine:3.25\n")[0].message, /build stage/);
assert.ok(!/build stage/.test(scanText("Dockerfile", "FROM alpine:3.25\nFROM debian:bullseye")[0].message));
console.log("more base images ok");

// --- Kubernetes removed apiVersions --------------------------------------------------------------
const K1 = "apiVersion: extensions/v1beta1\nkind: Ingress\nmetadata:\n  name: x\n";
assert.deepEqual(at("k8s/ingress.yaml", K1), ["Removed APIs|extensions/v1beta1 Ingress|eol"]);
assert.deepEqual(at("deploy.yaml", "apiVersion: v1\nkind: ConfigMap\n---\n" + K1), ["Removed APIs|extensions/v1beta1 Ingress|eol"]);
assert.deepEqual(at("deploy.yaml", "apiVersion: apps/v1\nkind: Deployment\n"), []);               // still served
assert.deepEqual(at("deploy.yaml", "apiVersion: networking.k8s.io/v1beta1\nkind: Deployment\n"), []); // wrong kind pair
assert.deepEqual(at("k8s/x.yaml", "# apiVersion: extensions/v1beta1\nkind: Ingress\n"), []);      // comment
assert.deepEqual(at(".github/workflows/x.yml", K1), []);                                         // workflow file
assert.deepEqual(at("deploy.yaml", "kind: Foo\n  apiVersion: extensions/v1beta1\n"), []);        // indented
assert.deepEqual(at("k8s/x.yaml", '{{- if .Capabilities.APIVersions.Has "extensions/v1beta1" }}\n' + K1), []); // Helm fallback
assert.deepEqual(at("k8s/x.yaml", 'apiVersion: "{{ .Values.api }}"\nkind: Ingress\n'), []);      // templated
assert.ok(scannable("manifests/app.yaml") && scannable("k8s/deploy.yaml"));
// Regression: identical apiVersion lines resolve to their own document, not the first occurrence.
const PSP = "apiVersion: policy/v1beta1\nkind: PodSecurityPolicy\n---\napiVersion: policy/v1beta1\nkind: Foo\n";
{
  const h = scanText("k8s/psp.yaml", PSP);
  assert.deepEqual(h.map(x => `${x.line}|${x.id}`), ["1|policy/v1beta1 PodSecurityPolicy"]);
}
{
  const h = scanText("k8s/mixed.yaml", "apiVersion: extensions/v1beta1\nkind: Deployment\n---\napiVersion: extensions/v1beta1\nkind: Ingress\n");
  assert.deepEqual(h.map(x => `${x.line}|${x.id}`), ["1|extensions/v1beta1 Deployment", "4|extensions/v1beta1 Ingress"]);
}
{
  const h = scanText("k8s/helm.yaml", K1 + "---\n{{- if .Capabilities.APIVersions.Has \"extensions/v1beta1\" }}\n" + K1);
  assert.deepEqual(h.map(x => `${x.line}|${x.id}`), ["1|extensions/v1beta1 Ingress"]); // only the first doc's occurrence fires
}
{ // Helm {{- else -}} version fallback (yacy chart): the final apiVersion is guarded too.
  const h = scanText("charts/yacy/templates/ingress.yaml",
    '{{- if semverCompare ">=1.19-0" .Capabilities.KubeVersion.GitVersion }}\n' +
    "apiVersion: networking.k8s.io/v1\n" +
    '{{- else if semverCompare ">=1.14-0" .Capabilities.KubeVersion.GitVersion }}\n' +
    "apiVersion: networking.k8s.io/v1beta1\n" +
    "{{- else -}}\n" +
    "apiVersion: extensions/v1beta1\n" +
    "{{- end }}\n" +
    "kind: Ingress\n");
  assert.deepEqual(h, []);
}
console.log("more k8s ok");

// --- Web frameworks (Django, Rails, Spring Boot, Angular) ------------------------------------------
assert.deepEqual(at("requirements.txt", "Django==4.2.7"), ["Frameworks|Django 4.2|eol"]);
assert.deepEqual(at("requirements/prod.txt", "django[argon2]~=5.1.2"), ["Frameworks|Django 5.1|eol"]);
assert.deepEqual(at("local-requirements.txt", "Django==4.2.24"), ["Frameworks|Django 4.2|eol"]);  // prefixed name (microsoft/playwright-pytest)
assert.deepEqual(at("requirements.txt", "django>=4.2"), []);                                     // lower bound
assert.deepEqual(at("requirements.txt", "django~=4.2"), []);                                     // two-part ~= allows newer minors
assert.deepEqual(at("requirements.txt", "# Django==4.2.7"), []);                                 // comment
assert.deepEqual(at("pyproject.toml", 'django = "5.1.4"'), ["Frameworks|Django 5.1|eol"]);       // Poetry bare version = exact
assert.deepEqual(at("pyproject.toml", 'django = "^5.1.0"'), []);                                 // caret allows 5.2 LTS
assert.deepEqual(at("pyproject.toml", '"Django~=5.1.3",'), ["Frameworks|Django 5.1|eol"]);
assert.deepEqual(at("Pipfile", 'django = "==4.2"'), ["Frameworks|Django 4.2|eol"]);
assert.deepEqual(at("Gemfile.lock", "    rails (7.1.3)"), ["Frameworks|Rails 7.1|eol"]);
assert.deepEqual(at("Gemfile", "gem 'rails', '~> 7.0.4'"), ["Frameworks|Rails 7.0|eol"]);
assert.deepEqual(at("Gemfile", "gem 'rails', '~> 7.1'"), []);                                    // two-part ~>
assert.deepEqual(at("pom.xml", "<parent>\n<artifactId>spring-boot-starter-parent</artifactId>\n<version>3.3.5</version>\n</parent>"),
  ["Frameworks|Spring Boot 3.3|eol"]);
assert.deepEqual(at("build.gradle", "id 'org.springframework.boot' version '3.4.1'"), ["Frameworks|Spring Boot 3.4|eol"]);
assert.deepEqual(at("build.gradle.kts", 'implementation platform("org.springframework.boot:spring-boot-gradle-plugin:3.5.0")'),
  ["Frameworks|Spring Boot 3.5|eol"]);
assert.deepEqual(at("package.json", '{"dependencies":{"@angular/core":"^18.2.0"}}'), ["Frameworks|Angular 18|eol"]);
assert.deepEqual(at("package.json", '{"dependencies":{"@angular/core":">=18.0.0"}}'), []);       // range
assert.ok(scannable("requirements.txt") && scannable("Pipfile") && scannable("Gemfile.lock") && scannable("pom.xml") && scannable("build.gradle"));
console.log("more frameworks ok");

// --- Node/PHP/Ruby declarations ---------------------------------------------------------------------
assert.deepEqual(at("package.json", '{\n  "engines": {\n    "node": "18.x"\n  }\n}'), ["Runtimes|Node.js 18|eol"]);
assert.deepEqual(at("package.json", '{"engines":{"node":"^18.0.0"}}'), ["Runtimes|Node.js 18|eol"]);
assert.deepEqual(at("package.json", '{"engines":{"node":">=18"}}'), []);                          // open range
assert.deepEqual(at("package.json", '{"engines":{"node":"18 || 20"}}'), []);                     // union
assert.deepEqual(at("package.json", '{\n  "engines": {\n    "node": "24.x"\n  }\n}'), []);        // supported
assert.deepEqual(at("netlify.toml", 'NODE_VERSION = "18"'), ["Runtimes|Node.js 18|eol"]);
assert.deepEqual(at("vercel.json", '{"build": {"nodeVersion": "16.x"}}'), ["Runtimes|Node.js 16|eol"]);
assert.deepEqual(at("composer.json", '{"require":{"php":"^7.2"}}'), ["Runtimes|PHP 7.4|eol"]);
assert.deepEqual(at("composer.json", '{"require":{"php":"~8.1.0"}}'), ["Runtimes|PHP 8.1|eol"]);
assert.deepEqual(at("composer.json", '{"config":{"platform":{"php":"8.0.30"}}}'), ["Runtimes|PHP 8.0|eol"]);
assert.deepEqual(at("composer.json", '{"require":{"php":"^8.1"}}'), []);                         // allows supported 8.x
assert.deepEqual(at("composer.json", '{"require":{"php":">=7.4"}}'), []);                        // lower bound
assert.deepEqual(at("Gemfile", "ruby '3.1.4'"), ["Runtimes|Ruby 3.1|eol"]);
assert.deepEqual(at("Gemfile", "ruby '~> 3.1.4'"), ["Runtimes|Ruby 3.1|eol"]);
assert.deepEqual(at("Gemfile", "ruby '~> 2.7'"), ["Runtimes|Ruby 2.7|eol"]);
assert.deepEqual(at("Gemfile", "ruby '>= 3.0'"), []);                                            // lower bound
assert.deepEqual(at("netlify.toml", '# NODE_VERSION = "18"'), []);                               // comment
assert.ok(scannable("netlify.toml") && scannable("vercel.json") && scannable("composer.json"));
console.log("more declarations ok");

// --- Google Maps legacy APIs (shutdown rules via providers/removed-fields.json) --------------------
const rm = (path, src) => scanText(path, src).filter(h => h.category === "Removed APIs").map(h => `${h.id}|${h.tier}`);
assert.deepEqual(rm("a.js", "const h = new google.maps.visualization.HeatmapLayer({ data });"),
  ["Maps JavaScript API Heatmap Layer|breaks"]);
assert.deepEqual(rm("a.tsx", "const m = () => <HeatmapLayer />; import google from 'google';"),
  ["Maps JavaScript API Heatmap Layer|breaks"]);
assert.deepEqual(rm("a.js", "const d = new google.maps.drawing.DrawingManager();"),
  ["Maps JavaScript API Drawing Library|breaks"]);
assert.deepEqual(rm("a.js", "const k = new google.maps.KmlLayer(url);"),
  ["Maps JavaScript API KmlLayer|breaks"]);
assert.deepEqual(rm("a.js", "drawingModes: [google.maps.drawing.OverlayType.POLYGON]; import google from 'google';"),
  ["Maps JavaScript API Drawing Library|breaks"]);
assert.deepEqual(rm("a.jsx", "const m = () => <HeatmapLayerF data={pts} />; import google from 'google';"),
  ["Maps JavaScript API Heatmap Layer|breaks"]);
assert.deepEqual(rm("a.js", "const m = new google.maps.Marker({ position });"), []);              // still live API
assert.deepEqual(rm("a.js", "const k = new KmlLayer(url);"), []);                                // no google.* reference
assert.deepEqual(rm("a.js", " * A wrapper around `google.maps.KmlLayer`"), []);                  // JSDoc comment
assert.deepEqual(rm("a.js", "// new google.maps.visualization.HeatmapLayer()"), []);             // commented-out code
assert.deepEqual(rm("a.ts", "    drawingMode?: google.maps.drawing.OverlayType"), []);           // type annotation
assert.deepEqual(rm("a.ts", "  defaultOptions?: google.maps.drawing.DrawingManagerOptions"), []); // type annotation
console.log("more google maps ok");

// --- Vendor JDK images and pins ----------------------------------------------------------------------
assert.deepEqual(at("Dockerfile", "FROM eclipse-temurin:24-jre"), ["Runtimes|Temurin 24|eol"]);
assert.deepEqual(at("Dockerfile", "FROM container-registry.oracle.com/java/jdk:17"), ["Runtimes|Oracle JDK 17|eol"]);
assert.match(scanText("Dockerfile", "FROM container-registry.oracle.com/java/jdk:17")[0].message, /Oracle Premier Support for JDK 17 ended on 2026-09-30/);
assert.deepEqual(at("Dockerfile", "FROM mcr.microsoft.com/openjdk/jdk:21-ubuntu"), []);           // not in data
assert.deepEqual(at("Dockerfile", "FROM container-registry.oracle.com/java/openjdk:17"), []);    // openjdk not covered
assert.deepEqual(at("Dockerfile", "FROM eclipse-temurin:17-jdk"), []);                            // supported (eol 2029)
assert.deepEqual(at("Dockerfile", "FROM openjdk:17"), []);                                        // no vendor data
assert.deepEqual(at(".sdkmanrc", "java=24.0.2-tem"), ["Runtimes|Temurin 24|eol"]);
assert.deepEqual(at(".tool-versions", "java temurin-26"), ["Runtimes|Temurin 26|eol"]);
assert.deepEqual(at("Dockerfile", "# FROM eclipse-temurin:24"), []);                              // comment
assert.ok(scannable(".sdkmanrc"));
console.log("more jdks ok");
