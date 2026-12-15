---
title: "HTB Academy: Web Information Gathering"
date: 2026-08-04
draft: false
description: "Web reconnaissance: WHOIS, virtual host discovery and crawling."
module: "Information Gathering - Web Edition"
tier: II
difficulty: Easy
tags: [web-reconnaissance, vhost-enumeration, web-crawling]
tools: [whois, curl, gobuster, ffuf, ReconSpider]
---
> [!info]
> The target was `154.57.164.75` in my session, with the web server on port `30352`. Answers to the module's questions are blurred in the screenshots.

## TL;DR

Passive and active web recon against `inlanefreight`: WHOIS for registrar details, banner grabbing for the server software, virtual host fuzzing with `ffuf` to find two hidden subdomains, directory enumeration that turned up a `robots.txt` pointing at a hidden admin page with an API key, and a crawl of the dev site that exposed an email address and a developer comment containing the next API key.

## Scope & objective

Gather as much information as possible about the `inlanefreight.com` domain and the `inlanefreight.htb` site on the target system, using recon only: registrar details, the web server software, hidden directories and subdomains, and anything a crawler can pull from the pages.

## Attack chain

```mermaid
flowchart LR
  A[WHOIS<br/>inlanefreight.com] --> B[Banner grab<br/>inlanefreight.htb]
  B --> C[vhost fuzzing<br/>web1337]
  C --> D[Directory enumeration<br/>robots.txt]
  D --> E[Hidden admin page<br/>API key]
  C --> F[vhost fuzzing<br/>dev.web1337]
  F --> G[Crawl with ReconSpider<br/>email and API key in comment]
```

## Walkthrough

### Phase 1: Passive recon (WHOIS)

Perform a `whois` check to find the registrar details, including the `IANA ID`

```sh
whois inlanefreight.com
```

![[Pasted image 20260805175050-redacted.webp]]
*whois query identifying the registrar's IANA ID*

### Phase 2: Web server fingerprinting

Start with updating `/etc/hosts` to resolve the `inlanefreight.htb` domain to the target IP.

```sh
echo "154.57.164.75" inlanefreight.htb | sudo tee -a /etc/hosts
```

Visiting the page shows a page with just plain text

![[Pasted image 20260805230601.webp]]
*Main page of inlanefreight.htb:30352*

Perform web server request for header and banner on `inlanefreight.htb`, revealing the server software in the `Server` header.

```sh
curl -IL http://inlanefreight.htb:30352
```

![[Pasted image 20260805224729-redacted.webp]]
*Web header and banner response revealing the server software*

### Phase 3: Virtual host and directory enumeration

To find the hidden admin directory, perform subdomain enumeration using `ffuf`.

Start with capturing the host header word count with non-existent subdomain, to filter out by the response size.

```sh
curl -s -H "Host: nonexistent-random-string123.inlanefreight.htb:30352" http://inlanefreight.htb:30352 | wc -c
```

In this case this returned `120`, supply this number to the `-fs` field on the `ffuf` fuzz.

```sh
ffuf -w /usr/share/seclists/Discovery/DNS/subdomains-top1million-110000.txt -u http://inlanefreight.htb:30352 -H "Host: FUZZ.inlanefreight.htb:30352" -fs 120 -t 100
```

This discovers the subdomain `web1337`

![[Pasted image 20260805225832.webp]]
*Subdomain enumeration tool `ffuf` discovers subdomain `web1337`*

Add this subdomain to `/etc/hosts`

```sh
echo "154.57.164.75" web1337.inlanefreight.htb | sudo tee -a /etc/hosts
```

Visiting this subdomain shows page with plain text

![[Pasted image 20260805230728.webp]]
*Main page of web1337.inlanefreight.htb:30352*

Perform directory enumeration on the discovered subdomain. This reveals `robots.txt`

```sh
gobuster dir -u http://web1337.inlanefreight.htb:30352/ -w /usr/share/seclists/Discovery/Web-Content/common.txt
```

![[Pasted image 20260805231004.webp]]
*Directory enumeration reveals robots.txt*

Visiting `http://web1337.inlanefreight.htb:30352/robots.txt` reveals hidden path to `/admin_h1dd3n`.

```html
User-agent: *
Allow: /index.html
Allow: /index-2.html
Allow: /index-3.html
Disallow: /admin_h1dd3n
```

Visiting `http://web1337.inlanefreight.htb:30352/admin_h1dd3n/` shows the API key

![[Pasted image 20260805232206-redacted.webp]]
*API key found in hidden admin directory*

### Phase 4: Crawling the dev site

So far we have had only plain text pages without any links to crawl.

Perform further subdomain enumeration from `web1337.inlanefreight.htb` using same `ffuf` method

Start with capturing the host header word count with non-existent subdomain, to filter out by the response size.

```sh
curl -s -H "Host: nonexistent-random-string123.web1337.inlanefreight.htb:30352" http://inlanefreight.htb:30352 | wc -c
```

This returned `120`, supply this number to the `-fs` field on the `ffuf` fuzz.

```sh
ffuf -w /usr/share/seclists/Discovery/DNS/subdomains-top1million-110000.txt -u http://web1337.inlanefreight.htb:30352 -H "Host: FUZZ.web1337.inlanefreight.htb:30352" -fs 120 -t 100
```

This found `dev`

![[Pasted image 20260805233317.webp]]
*Subdomain enumeration tool `ffuf` discovers subdomain `dev`*

Add this subdomain to `/etc/hosts`

```sh
echo "154.57.164.75 dev.web1337.inlanefreight.htb" | sudo tee -a /etc/hosts
```

Visiting `http://dev.web1337.inlanefreight.htb:30352/` shows a page with link to another page, clicking the link leads to another page.

![[Pasted image 20260805233504.webp]]
*Main page of dev.web1337.inlanefreight.htb:30352*

Use a web crawler to navigate the pages

```sh
python3 ~/tools/ReconSpider.py http://dev.web1337.inlanefreight.htb:30352
```

This outputs a `results.json` file to view, which discovers an email address and a comment left by the developers about the future API key

```sh
cat results.json
```

![[Pasted image 20260805235636-redacted.webp]]
*Web crawler result finding an email address and a developer comment on the future API key*

## Findings & Remediation

| Severity | Finding | Impact | Recommendation |
| -------- | ------- | ------ | -------------- |
| High | API key exposed on an unauthenticated admin page (`/admin_h1dd3n` on `web1337`) | Anyone who finds the page can use the API with the key | Remove secrets from web pages, put admin pages behind authentication, and rotate the key |
| Medium | Developer comment in HTML discloses the next API key (`dev.web1337`) | The replacement key is compromised before it is deployed | Strip comments from production builds and never put secrets in page source |
| Medium | `robots.txt` discloses the hidden admin path | Points attackers directly at sensitive content | Don't rely on `robots.txt` to hide content; protect the path with access control |
| Medium | Development virtual hosts reachable (`web1337`, `dev.web1337`) | Unfinished and unhardened sites widen the attack surface | Restrict dev hosts to internal networks or require authentication |
| Low | Server software and version disclosed in the `Server` header | Helps attackers match known vulnerabilities to the server | Suppress or genericise the `Server` header |
| Info | Email address exposed on the dev site | Can be used for phishing or username guessing | Use role addresses and keep test accounts off public pages |
