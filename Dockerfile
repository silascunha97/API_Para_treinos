# --- STAGE 1: Build ---
FROM node:20-alpine AS builder

WORKDIR /app

# Copia arquivos de dependência e o schema do Prisma (necessário para o postinstall "prisma generate")
COPY package*.json ./
COPY prisma ./prisma

# Instala todas as dependências (incluindo devDependencies para build).
# --omit=optional: o devDependency "prisma" traz opcionalmente @prisma/dev
# (pglite-tools/@emnapi, um banco embutido em WASM que não usamos), cujos
# binários variam por plataforma e conflitam entre o lockfile gerado no
# Windows e a resolução dentro do container Linux. Como não é necessário
# para build nem runtime, pular optionalDependencies evita o conflito.
RUN npm ci --omit=optional

# Copia o código fonte
COPY . .

# Compila o projeto (caso use TypeScript)
RUN npm run build --if-present

# --- STAGE 2: Runner (Produção) ---
FROM node:20-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Copia apenas o necessário do estágio de build
COPY package*.json ./
# --ignore-scripts evita rodar o postinstall "prisma generate": o cliente já vem
# pré-compilado em dist/generated e o CLI do Prisma (devDependency) não existe aqui.
RUN npm ci --only=production --ignore-scripts

COPY --from=builder /app/dist ./dist

# Expõe a porta do servidor GraphQL/Express
EXPOSE 4000

# Executa a aplicação (mesmo entrypoint do "npm start" e do "npm run dev":
# a app real em src/main/app.ts, não o protótipo legado em src/index.ts)
CMD ["node", "dist/src/main/app.js"]