---
title: 如何在 NixOS 上使用以 OpenSSL 作为后端的 Sequoia-PGP
published: 2026-12-05
description: Sequoia-PGP + NixOS，但后端是 OpenSSL
tags: [PGP,NixOS,加密]
category: 技术
draft: false
---
想必看这篇文章的大家都知道 EdDSA 算法最近出的事了吧

不知道的可以去看[这篇文章](https://rebel1725.codeberg.page/blog/zh/post/generate-and-use-a-post-quantum-openpgp-key-pair-with-sequoia-pgp)

在[这篇文章](https://rebel1725.codeberg.page/blog/zh/post/generate-and-use-a-post-quantum-openpgp-key-pair-with-sequoia-pgp)中，文章作者介绍了如何在某些系统/发行版上使用 Sequoia-PGP 的方法，这篇文章算是一个补充

因为 Nixpkgs 中所包含的 Sequoia-PGP 使用的后端是 Nettle 而非 OpenSSL，所以我们需要使用 cargo 安装并切换到 OpenSSL 后端

而直接使用 cargo 安装的话，就丧失了 NixOS 的一大优势────声明化配置与复现方便

本文介绍的方法需要使用 Home Manager

废话不多说，进入正题

首先，你需要一个正常运行且开启了 Flake 功能，安装了 Home Manager 的 NixOS 系统

接下来，在 `flake.nix` 文件的 `modules` 字段中写入以下内容

```diff lang="nix" title="flake.nix"
      modules = [
        ./hosts/thinkpad
        home-manager.nixosModules.home-manager
        {
          home-manager.useGlobalPkgs = true;
          home-manager.useUserPackages = true;
          home-manager.extraSpecialArgs = { inherit inputs; };
        }
+        ({ pkgs, ... }: {
+          nixpkgs.overlays = [
+            (final: prev: {
+              sequoia-sq = prev.sequoia-sq.overrideAttrs (_: {
+                cargoBuildNoDefaultFeatures = true;
+                cargoBuildFeatures = [ "crypto-openssl" ];
+                doCheck = false;
+              });
+            })
+          ];
+        })
      ];
```

这段内容的意思是覆盖 Nixpkgs 中的 sequoia-sq 包，使用 cargo 安装并启用 OpenSSL 后端

然后，在 `home.nix` 中的 `home.packages` 字段中填入 `sequoia-sq`，再执行 `sudo nixos-rebuild switch`，就完成了

重建完成后，在终端输入 `sq version`，输出字段中如果包含 `with cryptographic backend OpenSSL`，那么就成功了

接下来的步骤可以看[这里](https://rebel1725.codeberg.page/blog/zh/post/generate-and-use-a-post-quantum-openpgp-key-pair-with-sequoia-pgp/#%E7%94%9F%E6%88%90%E4%BD%A0%E7%9A%84%E7%AC%AC%E4%B8%80%E4%B8%AA%E5%AF%86%E9%92%A5%E5%AF%B9)

那么本篇文章就至此结束了