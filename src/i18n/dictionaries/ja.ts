import type { Dictionary } from "../types";

// Machine-drafted: have a native speaker review changes.
export const ja: Dictionary = {
  meta: {
    title: "サオ・ヴィサル · ソフトウェア開発者",
    description:
      "サオ・ヴィサルは、カンボジア・プノンペンのソフトウェア開発者、AI開発インターンです。ロボットの案内で、プロフィール、技術スタック、プロジェクト、経歴をご覧ください。",
  },
  person: {
    name: "サオ・ヴィサル",
    role: "ソフトウェア開発者",
    location: "カンボジア・プノンペン",
  },
  nav: {
    skip: "本文へスキップ",
    sections: "セクション",
    about: "自己紹介",
    stack: "スタック",
    projects: "プロジェクト",
    experience: "経歴",
    contact: "連絡先",
    home: "ホーム",
    cv: "履歴書",
    language: "言語",
    tui: "Terminal",
    tuiHint: "ターミナル版を開く",
    toLight: "ライトモードに切り替え",
    toDark: "ダークモードに切り替え",
    appearance: {
      button: "カラー",
      lightStyle: "ページ",
      dark: "ダーク",
      accent: "アクセント",
      styles: { white: "ホワイト", mist: "ミスト", paper: "ペーパー", gray: "グレー", dusk: "ダスク", sage: "セージ", lavender: "ラベンダー", sky: "スカイ", blush: "ブラッシュ" },
      accents: {
        azure: "アジュール",
        violet: "バイオレット",
        emerald: "エメラルド",
        amber: "アンバー",
        rose: "ローズ",
        teal: "ティール",
      },
      layouts: {
        bubbleSize: {
          heading: "吹き出し：サイズ",
          options: { medium: "中", large: "大", xl: "特大" },
        },
        bubblePos: {
          heading: "吹き出し：位置",
          options: { side: "右", left: "左", above: "上", high: "高め" },
        },
        titles: {
          heading: "セクション見出し",
          options: { rule: "ライン", eyebrow: "アイブロウ", numeral: "数字", underline: "下線", plain: "シンプル" },
        },
        projectText: {
          heading: "プロジェクト説明",
          options: { terminal: "ターミナル", clean: "クリーン", tags: "タグ", editorial: "エディトリアル" },
        },
      },
    },
  },
  social: {
    listLabel: "SNSと連絡先",
    github: "GitHub",
    linkedin: "LinkedIn",
    email: "メール",
    phone: "電話",
  },
  hero: {
    titleBefore: "こんにちは、",
    titleAfter: "です。",
    contact: "お問い合わせ",
    scroll: "スクロールしてください。ご案内します",
    loading: {
      title: "ロボットを待っています",
      engine: "3Dエンジン",
      models: "ロボットモデル",
      landing: "着陸",
      ok: "ok",
      hint: "ロボットが向かっています",
    },
  },
  overlay: {
    close: "閉じる",
  },
  cv: {
    title: "履歴書",
    download: "ダウンロード",
    loading: "履歴書を読み込み中…",
    open: "履歴書を開く",
    zoomIn: "拡大",
    zoomOut: "縮小",
    previewFailed: "履歴書のプレビューを読み込めませんでした。",
  },
  quickContact: {
    title: "メッセージを送る",
    call: "電話する",
  },
  about: {
    title: "自己紹介",
    intro:
      "Webアプリと AI ツールを作るソフトウェア開発者です。インターンシップやチームプロジェクトを通して学び、実用的なソフトウェアで現実の課題を解決することが好きです。",
    now: { label: "現在", value: "AI開発インターン", detail: "CamCyber · 2026年8月から" },
    education: {
      label: "学歴",
      value: "コンピューターサイエンス学士",
      detail: "CADT · 2024年 – 在学中",
    },
    location: { label: "所在地", value: "プノンペン", detail: "カンボジア · UTC+7" },
    languages: {
      label: "言語",
      items: [
        { name: "クメール語", level: "流暢", bars: 3 },
        { name: "英語", level: "流暢", bars: 3 },
        { name: "日本語", level: "JLPT N4", bars: 1 },
      ],
    },
  },
  stack: {
    title: "技術スタック",
    groups: {
      languages: "言語",
      frontend: "フロントエンドとモバイル",
      backend: "バックエンド",
      databases: "データベース",
      ai: "AIツール",
      tools: "ツールとクラウド",
    },
  },
  projects: {
    title: "プロジェクト",
    live: "公開サイト",
    code: "ソースコード",
    gallery: {
      expand: "{name} のスクリーンショットを拡大表示",
      close: "閉じる",
      previous: "前のスクリーンショット",
      next: "次のスクリーンショット",
      shot: "{name}、スクリーンショット {n} / {total}",
    },
    entries: {
      duke: {
        name: "Duke AI",
        kind: "AIアシスタント",
        role: "AI開発インターン · CamCyber",
        summary:
          "プロジェクト管理Webアプリ NexTask に組み込まれたチャットアシスタント。チャットを読み取り、プラットフォームのAPIを呼び出してプロジェクトやタスクを参照・変更します。",
        shots: [
          "プロジェクトの横でチャット",
          "考える過程と質問",
          "グラフと確認してから実行する操作",
          "タスクの記録とスラッシュコマンド",
          "MCP接続とスクリーンショット",
          "壁紙とメモリー",
          "スマートフォンでも",
        ],
      },
      nakatani: {
        name: "Nakatani",
        kind: "業務用Webアプリ",
        role: "フルスタック開発インターン · NEXT MAKE",
        summary:
          "日本の自動車整備会社向けの管理Webアプリ。顧客、車両、代車、スタッフ、作業を管理します。",
        shots: ["ダッシュボード"],
      },
      tui: {
        name: "Portfolio-TUI",
        kind: "ターミナルアプリ",
        role: "個人プロジェクト",
        summary:
          "React と Ink で作った、ターミナルで動くポートフォリオ。ttyd でブラウザからも使えます。",
        shots: ["ターミナルの中のポートフォリオ", "自己紹介", "経歴", "プロジェクト", "ロゴ付きのスキル"],
      },
      komplex: {
        name: "KOMPLEX",
        kind: "学習プラットフォーム",
        role: "チームプロジェクト · 卒業制作",
        summary:
          "カンボジアの高校生向けのオープンソースSTEM学習サイト。授業はクメール語で、国のカリキュラムに沿っています。",
        shots: [
          "クメール語のSTEM授業",
          "学年と教科ごとの授業",
          "3Dモデル",
          "インタラクティブなグラフ",
          "動画の授業",
          "フォーラム",
          "AIチューター",
          "スマートフォンでも",
        ],
      },
      food: {
        name: "Smart Food Delivery",
        kind: "機械学習アプリ",
        role: "チームプロジェクト · CADT",
        summary:
          "フードデリバリーの配達時間を予測します。レストラン、届け先、注文時刻を選ぶと、5つのモデルによる予測を返します。",
        shots: [
          "配達時間の予測",
          "届け先を選ぶ",
          "予測結果",
          "ルートの探索",
          "データセット",
          "配達時間を左右する要因",
          "モデルの比較",
        ],
      },
      epl: {
        name: "Premier League Predictor",
        kind: "機械学習アプリ",
        role: "チームプロジェクト · CADT",
        summary:
          "2019/20シーズンのプレミアリーグの試合の勝ち・引き分け・負けを予測します。特徴量はチームの調子、期待ゴール、過密日程で、すべてキックオフ前のデータだけから計算しています。",
        shots: ["試合の予測", "試合予測ツール", "各対策の効果", "モデルの精度"],
      },
      daklouk: {
        name: "Dak Louk",
        kind: "モバイルマーケットプレイス",
        role: "チームプロジェクト · CADT",
        summary:
          "ユーザーと出品者の2つのモードを持つ Flutter 製マーケットプレイスアプリ。出品者は商品を出してライブ配信を行い、ユーザーは閲覧・注文・チャットができます。データは SQLite に保存します。",
        shots: ["マーケットプレイスアプリ", "登録とフィード", "注文"],
      },
      applyjob: {
        name: "Apply Job CLI",
        kind: "コマンドラインツール",
        role: "個人プロジェクト",
        summary:
          "求人への応募を準備するコマンドラインツール。メッセージを書き、履歴書とカバーレターをPDFで用意し、自分の Gmail か Telegram に下書きを開くので、確認してから送信できます。",
        shots: [
          "ターミナルやエージェントから",
          "いくつかの質問に答えるだけ",
          "Gmailの応募下書き",
          "Telegramの添付プレビュー",
          "AIエージェント向け",
        ],
      },
      anki: {
        name: "Anki Clone",
        kind: "学習アプリ",
        role: "個人プロジェクト",
        summary:
          "間隔反復で日本語の単語を覚えるアプリ。漢字が表示され、読みをかなで入力し、カードを「簡単」「普通」「難しい」で評価すると次の復習日が決まります。",
        shots: ["日本語単語トレーナー", "サインイン", "読みを入力", "答え"],
      },
    },
  },
  experience: {
    title: "経歴",
    current: "現在",
    arriving: "まもなく到着",
    stopOf: "{total} か所中 {n} か所目",
    places: { home: "タケオ", city: "プノンペン" },
    entries: {
      cadt: {
        org: "カンボジア・デジタル技術アカデミー（CADT）",
        kind: "学歴",
        roles: ["コンピューターサイエンス", "ソフトウェア工学"],
        period: "2024年 – 現在",
        summary:
          "最終学年。ソフトウェア工学、システム設計、チームでの実践的な開発に取り組んでいます。",
      },
      ngep2: {
        org: "Next-Gen Engagement Program · 第2期",
        kind: "プログラム",
        roles: ["チューター", "チームプロジェクト"],
        period: "2025年8月 – 9月",
        summary:
          "CADTの後輩にアルゴリズム、JavaScript、Webデザイン、データベースを教え、チームで KOMPLEX を開発して2位を受賞しました。",
      },
      nextmake: {
        org: "NEXT MAKE inc.co",
        kind: "インターンシップ",
        roles: ["フルスタック開発インターン"],
        period: "2026年4月 – 7月",
        summary: "日本のクライアント向けのフルスタックWebアプリを開発・保守しました。",
      },
      ngep3: {
        org: "Next-Gen Engagement Program · 第3期",
        kind: "プログラム",
        roles: ["メンター"],
        period: "2026年8月 – 9月",
        summary:
          "実用的なアプリをチームで開発するCADTの後輩を指導し、実践的なスキルや資料を共有しました。",
      },
      camcyber: {
        org: "CamCyber Tech Team",
        kind: "インターンシップ",
        roles: ["AIエンジニアインターン"],
        period: "2026年8月 – 現在",
        summary:
          "MCPツール連携を備えたAIチャットボットを開発し、外部のAIアプリがプラットフォームを操作できるようにしました。",
      },
    },
  },
  contact: {
    title: "連絡先",
    nameLabel: "お名前",
    emailLabel: "メール",
    messageLabel: "メッセージ",
    namePlaceholder: "お名前",
    emailPlaceholder: "you@example.com",
    messagePlaceholder: "お気軽にどうぞ…",
    send: "送信",
    sending: "送信中…",
    sent: "ありがとうございます。メッセージを送信しました。近いうちにお返事します。",
    failed: "送信できませんでした。こちらに直接メールしてください：",
    invalid: "お名前、正しいメールアドレス、メッセージを入力してください。",
    subject: "{name} さんからのメッセージ",
  },
  notFound: { title: "ロボットがそのページを見つけられませんでした。", back: "ツアーに戻る" },
  robot: {
    greeting: "こんにちは！ヴィサルです 👋",
    tour: "スクロールしてね。ご案内します。",
    about: "これが僕です！",
    stack: "僕の道具箱。スクロールすると順番に紹介します！",
    projects: "これまでに作ったものです。",
    experience: "シートベルトを締めて！🚗",
    contact: "乗ってくれてありがとう。気軽に声をかけてね！",
  },
};
