# Node公式イメージ
FROM node:20-bullseye

# 作業ディレクトリ
WORKDIR /workspace

# デフォルトは待機
CMD ["sleep", "infinity"]