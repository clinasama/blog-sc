---
title: 如何只用 30 人民币就获得一个可用的硬件密钥
published: 2026-11-28
description: 硬件密钥，但只需 30 人民币
tags: [硬件密钥,低成本]
category: 技术
draft: false
---
众所周知，账户被盗现象非常普遍，同时，也有许多预防的方法

而在这些方法中，使用硬件密钥可以说是防止账户被盗的一个好方法

但是硬件密钥们普遍昂贵，[YubiKey 5](https://www.yubico.com/fr/product/yubikey-5-series) 系列中，最便宜的也要 €69.60（约合 人民币 506.64）

即使是便宜点的 [CanoKey](https://canokeys.org)，也需要 100 多人民币

而本文章所介绍的硬件密钥方案，则只需要 30 人民币，就可以实现和 YubiKey 差不多的功能

废话少说，进入正题。

[LibreKeys](https://github.com/librekeys) 项目，是一个从已经转向商业化的 [PicoKeys](https://www.picokeys.com/) 项目的分叉，我们需要使用这个项目所提供的 [PicoForge](https://github.com/librekeys/picoforge) 工具来配置我们的硬件密钥

[RS-Key](https://github.com/TheMaxMur/RS-Key) 项目，是一个将你的 RP2350 开发板变成一个硬件密钥的工具

既然都说到这里了，那么大家应该也猜到了，本文的主角就是上文所提到的 RP2350 开发板

这里我比较推荐购买微雪的 RP2350 One，这款开发板体积小巧，比较适合做硬件密钥，并且只需要 30 人民币就可以拿下

这款开发板大概长这样：

![rp2350-one-photo](./images/30cny-passkey/rp2350-one-photo.png)

然后，打开一个使用 Chromium 内核的浏览器并打开[这个网站](https://rskey.fob.wtf)

接下来，按住开发板上的 BOOT 按钮，插入电脑的 USB 接口

现在，网页应该是这样的：

![rskey-web-flasher](./images/30cny-passkey/rskey-web-flasher.png)

点击 "Connect and flash"

此时，浏览器会弹出这么一个窗口：

![webusb-flash](./images/30cny-passkey/webusb-flash.png)

点击已配对的设备，再点击连接，过一会就刷好了

然后，打开 [PicoForge 的 Releases 界面](https://github.com/librekeys/picoforge/releases)，下载最新版的 PicoForge 并安装

安装好后，进入主界面，点击 "Configurations" 

找到 "Identity" 部分，按照下面图片填写

![picoforge-identity](./images/30cny-passkey/picoforge-identity.png)

这样，就可以使用 [Yubico Authenticator](https://www.yubico.com/products/yubico-authenticator) 来管理 Passkey 了

同时，这个硬件密钥也可以用来保存 OpenPGP 私钥，这个的教程就晚点写了

至此，本篇文章就结束了，谢谢大家的观看