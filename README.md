# multimodalAI 使い方（Live2D リップシンク対応）

このプロジェクトは、マルチモーダル会話（テキスト/カメラ/画面）と音声合成に加え、Live2D キャラクターのリップシンクと表情・モーション適用を行う最小構成を含みます。

- リポジトリ: `kafy-AI/multimodalAI`（参考）
- 参考動画: [YouTube](https://youtu.be/-U0c5l9K5XE?si=wKBtbTw2JLJgMsQZ)

## セットアップ

1. Python 3.10+ をインストール
2. 仮想環境作成と依存関係インストール（PowerShell）
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

## Live2D ビューワ（ブラウザ）

- フォルダ: `live2d_viewer/`
- 起動: 任意のHTTPサーバで配信（例）
```powershell
python -m http.server 8000 -d live2d_viewer
```
- ブラウザで `http://127.0.0.1:8000` を開き、`Model3.json` に `model3.json` のパスを入力し Load。
  - 例: `../YourModel/YourModel.model3.json`
- UI から Expression（`exp3.json` で定義された名前）と Motion（`model3.json` の motions）を選択可能。

## リップシンク（WebSocket）

- サーバ: `scripts/ws_lipsync_server.py`
- 起動:
```powershell
python scripts/ws_lipsync_server.py
```
- ビューワは `ws://127.0.0.1:8765` に自動接続し、マイク音量から算出した口パク値を `ParamMouthOpenY` に反映します。

## カメラ選択（OpenCV）

- ユーティリティ: `utils/camera_scan.py`
```powershell
python utils/camera_scan.py
```
- `OK` と出たインデックスを既存スクリプト（例: `main.py` の `cv2.VideoCapture(index)`）に指定してください。
  - OBS 仮想カメラを共有したい場合は、OBS 側で仮想カメラを有効化し、同インデックスを選びます。

## 既存スクリプトについて

- ルート直下の `main.py` は、Google Live API を用いたリアルタイム会話や TTS 再生・カメラ/画面キャプチャ送信を含むサンプルです。
- API キーなどは環境変数で設定してください。

## 注意

- Live2D の表情・モーションはモデルの `model3.json` で定義済みのものを呼び出す前提です。
- 表情ファイル（`*.exp3.json`）やモーション（`*.motion3.json`）を直接読み込みたい場合は、ビューワ側のローダ拡張が必要です。

## リンク

- GitHub: [`kafy-AI/multimodalAI`](https://github.com/kafy-AI/multimodalAI.git)
- 動画: [YouTube](https://youtu.be/-U0c5l9K5XE?si=wKBtbTw2JLJgMsQZ)
