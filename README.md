# 強化学習（人工知能入門）

[講義スライド（Web版）](https://kencatn.github.io/reinforcement-learning-lecture/)

Slidev で作成した講義資料です。ブラウザ上で数式・補足説明・インタラクティブな学習デモを利用できます。

## ローカルで閲覧

```sh
npm ci
npm run dev -- rl-lecture-short.md
```

## Web版のビルド

```sh
npm run build -- rl-lecture-short.md --base /reinforcement-learning-lecture/
```

GitHub Pages の Settings → Pages → Build and deployment → Source で **GitHub Actions** を選び、Actions の公開ワークフローを実行してください。
