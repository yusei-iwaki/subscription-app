# サブスク管理アプリ（Next.js × Prisma × AWS）構築ガイド

## 📌 概要

本プロジェクトでは、SES案件で求められる以下スキルを横断的に習得することを目的として、サブスクリプション管理アプリを構築します。

* フロントエンド：Next.js（TypeScript）
* バックエンド：Next.js API / Prisma
* API設計：OpenAPI
* インフラ：AWS（Terraform）
* 開発環境：DevContainer（Node20） + Docker（DB）
* CI/CD：GitHub Actions
* 外部連携：認証 or 決済API

---

## 🎯 機能要件

* ユーザー登録 / ログイン
* サブスクのCRUD（登録・一覧・更新・削除）
* 月額料金の管理
* 外部API連携（認証 or 決済）
* API仕様のドキュメント化（OpenAPI）

---

## 🏗️ 開発手順

---

### ① プロジェクト作成（Next.js）

```bash
npx create-next-app@latest subscription-app
cd subscription-app
```

* TypeScript：有効
* App Router：有効

---

### ② DBのみDockerで構築

#### docker-compose.yml

```yaml
version: '3.8'

services:
  db:
    image: mysql:8
    restart: always
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: subscription_db
    ports:
      - "3306:3306"
    volumes:
      - db-data:/var/lib/mysql

volumes:
  db-data:
```

#### 起動

```bash
docker-compose up -d
```

---

### ③ DevContainer構築（Node20環境）

ローカルのNodeバージョンに依存せず、開発環境を統一するためにDevContainerを使用します。

#### Dockerfile

```Dockerfile
FROM node:20

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

CMD ["sleep", "infinity"]
```

---

#### .devcontainer/devcontainer.json

```json
{
  "name": "subscription-app",
  "dockerComposeFile": "../docker-compose.yml",
  "service": "db",
  "workspaceFolder": "/app",
  "customizations": {
    "vscode": {
      "extensions": [
        "Prisma.prisma",
        "dbaeumer.vscode-eslint",
        "esbenp.prettier-vscode"
      ]
    }
  }
}
```

---

#### 起動

VSCodeで

👉 「Reopen in Container」

---

### ④ Prisma導入（DB設計）

※必ずDevContainer内で実行

```bash
npm install prisma @prisma/client
npx prisma init
```

---

#### .env

```env
DATABASE_URL="mysql://root:root@localhost:3306/subscription_db"
```

---

#### schema.prisma

```prisma
model User {
  id        String   @id @default(uuid())
  email     String   @unique
  createdAt DateTime @default(now())
  subscriptions Subscription[]
}

model Subscription {
  id        String   @id @default(uuid())
  name      String
  price     Int
  userId    String
  user      User     @relation(fields: [userId], references: [id])
  createdAt DateTime @default(now())
}
```

---

#### マイグレーション

```bash
npx prisma migrate dev
```

---

### ⑤ API実装（Next.js Route Handlers）

```ts
// app/api/subscriptions/route.ts
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  const body = await req.json();

  const subscription = await prisma.subscription.create({
    data: body,
  });

  return Response.json(subscription);
}
```

---

### ⑥ OpenAPIでAPI設計

#### openapi.yaml

```yaml
openapi: 3.0.0
info:
  title: Subscription API
  version: 1.0.0

paths:
  /subscriptions:
    get:
      summary: サブスク一覧取得
      responses:
        '200':
          description: OK
```

---

### ⑦ 外部API連携

例：

* 認証（Auth0 / Firebase Auth）
* 決済（Stripe）

考慮点：

* エラーハンドリング
* タイムアウト制御
* レスポンス整形

---

### ⑧ Terraform（AWS構築）

```bash
mkdir terraform
cd terraform
```

```hcl
provider "aws" {
  region = "ap-northeast-1"
}

resource "aws_db_instance" "default" {
  allocated_storage = 20
  engine            = "mysql"
  instance_class    = "db.t3.micro"
  username          = "admin"
  password          = "password"
}
```

```bash
terraform init
terraform apply
```

---

### ⑨ CI/CD（GitHub Actions）

```yaml
name: CI

on: [push]

jobs:
  build:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3
      - run: npm install
      - run: npm run lint
      - run: npm run build
```

---

### ⑩ テスト実装

```bash
npm install vitest
```

#### テスト観点

* 正常系
* 異常系（バリデーション）
* 外部API失敗時

---

## 📂 ディレクトリ構成

```
/app
  /api
  /subscriptions
/lib
  prisma.ts
/prisma
  schema.prisma
/terraform
/.github/workflows
/.devcontainer
```

---

## 🐳 本番環境（Next.jsをDockerで実行）

```Dockerfile
FROM node:20

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

RUN npm run build

CMD ["npm", "start"]
```

---

## 🧠 面談で話すポイント

* DevContainerを利用し、開発環境をDockerベースで統一
* ローカル環境に依存せずNode20環境で開発
* DBはDockerで分離し、軽量な開発構成を実現
* 本番はNext.jsもDocker化し環境差分を最小化
* Prismaによる型安全なDB操作
* OpenAPIによるAPIファースト設計
* TerraformによるIaC管理
* 外部API連携の設計経験
* CI/CDによる品質担保

---

## 🚀 今後の拡張案

* JWT認証
* OAuthログイン
* Stripe Webhook対応
* 支出グラフ可視化
* ECS / Fargateデプロイ
* CloudWatch監視

---

## ✅ ゴール

以下を説明できる状態になること：

* なぜDevContainerを使ったか
* なぜこの構成にしたか
* API・DB・インフラ設計の意図
* 外部API連携の考慮点
* テスト戦略

---

## 🔥 補足（重要ルール）

* npm install は必ずDevContainer内で実行
* ローカル環境のNodeは使用しない
* 環境に問題があれば「Rebuild Container」で復旧

---

以上で、SES面談レベルのスキルをカバーできます。
