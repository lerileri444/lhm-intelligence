# Liebherr Intelligence

Console web local para apoio à consulta de documentação e manutenção de guindastes portuários. A frota está predefinida como LHM 01 (400), LHM 02 (320) e LHM 03 (550).

## Executar

Requer Node.js e npm.

```sh
npm install
npm run dev
```

Verificar a versão de produção:

```sh
npm run lint
npm run build
npm run preview
```

O comando `npm run build` **regera o índice dos manuais** antes de compilar (`scripts/build-index.mjs`), usando `pdfjs-dist`. Para gerar o índice sem compilar, rode `npm run index`. Sempre que um PDF for adicionado, substituído ou removido de `public/manuals` e cadastrado em `src/data/documents.ts`, rode o indexador.

Em um tablet Android, abra a versão publicada no Chrome e use **Adicionar à tela inicial / Instalar aplicativo**. O service worker (`public/sw.js`) guarda o aplicativo, o índice e os PDFs abertos no dispositivo; a consulta funciona sem rede. A busca não envia conteúdo para servidor algum.

## Documentação

Os PDFs técnicos não são versionados neste repositório. Para usar a biblioteca e a busca local, coloque em `public/manuals` os documentos que você tem autorização para armazenar e distribuir. Rode `npm run index` para gerar `public/data/manualIndex.json`; esse índice é ignorado pelo Git porque contém texto extraído dos PDFs.

## Busca indexada

`npm run index` extrai texto de todos os PDFs cadastrados e grava `public/data/manualIndex.json`, com o número de cada página do PDF. A busca da tela inicial e o assistente consultam esse índice local:

- **Códigos E**: a Diagnoseliste Litronic 04/2013 é pesquisada por número de linha da tabela (por exemplo, `E553` → `S1+A-F10`), sem limitar a faixa E550–E569. O cartão curado dos códigos E550–E569 continua com prioridade, pois foi conferido manualmente.
- **Sinônimos PT → EN/DE**: `pressão do óleo do motor` encontra `engine oil pressure`; `parada de emergência` encontra `emergency stop`.
- **Citação**: cada trecho mostra documento, página do PDF e link para abrir o PDF já na página.
- **Regra de segurança**: trechos encontrados por busca automática são apresentados como texto literal, não como diagnóstico ou procedimento. Códigos e mensagens do assistente nunca inventam causa, reparo ou localização de componente.

O índice é gerado por extração de texto; páginas com texto ilegível ou diagramas somente em imagem podem não aparecer. Nessa situação o app diz que não encontrou e recomenda conferir o PDF original — ausência no índice não é ausência no manual.

## Visualização aumentada (HUD)

A área do equipamento recebe uma camada de HUD em CSS/SVG: radar com varredura, reticulado, leitura de escopo e — quando há resultado de busca — um marcador pulsante com código, identificador (`S1+A-F10`, por exemplo) e a fonte citada. É um recurso visual para leitura rápida no porto, não um modelo 3D.

O marcador está sempre rotulado como **“posição a confirmar”**. Sem os diagramas elétricos/hidráulicos e a conferência no equipamento, o app não transforma identificador em peça física nem desenha pino chutado.

## Registro de serviço

A seção **Manutenção** registra serviços por setor (operação, elétrica, mecânica, hidráulica, instrumentação ou suporte Liebherr), com código/mensagem, descrição, peça/identificador, operador por código, data/hora e foto opcional do monitor. Os dados ficam no `localStorage` do tablet (`lhm-service-records-v1`), podem ser filtrados por máquina e exportados em JSON. A sincronização via Wi-Fi está desabilitada até existir backend.

Fotos acima de 700 KB têm apenas o nome anexado, para não estourar a cota do navegador. Para não expor dados pessoais, use código do operador em vez de nome completo.

## Estrutura

- `src/App.tsx`: navegação e composição do console.
- `src/components/DocumentLibrary.tsx`: cartões, filtro e links locais para PDFs.
- `src/data/documents.ts`: metadados, escopo e ressalvas dos documentos.
- `src/data/demoData.ts`: frota, dados demonstrativos e trechos de falha já conferidos.
- `src/components/CraneIllustration.tsx`: render de referência do LHM 550; não é modelo 3D nem fonte de localização de componentes.
- `src/components/TechHud.tsx`: camada visual de HUD sobre o render; marcadores sempre como “posição a confirmar”.
- `src/components/ServiceLog.tsx` e `src/data/serviceRecords.ts`: formulário, histórico, persistência local e exportação dos registros por setor.
- `src/data/manualIndex.ts`: carregamento do índice, sinônimos PT/EN/DE e busca por página.
- `scripts/build-index.mjs`: extrator de texto dos PDFs (gera `public/data/manualIndex.json`).
- `public/manuals`: PDFs disponíveis na biblioteca.
- `public/sw.js` e `public/manifest.webmanifest`: instalação e funcionamento offline no Android.
- `public/images`: imagens de referência visual.

O PDF de `pdf/688972592-Electrical-Manual-En.pdf` **não** foi incluído: a capa identifica um guindaste de contêiner P236L (Work No. CC2114-18/20/25/30, Tangier Med II), com sistema ABB/Profinet/DiaMon3D — não é a documentação elétrica dos LHM. O datasheet LHM 320 da Nenzing foi copiado para `public/manuals`.

## Limites e segurança

O aplicativo ainda não se conecta ao guindaste, não monitora telemetria, não possui backend nem IA generativa. Leituras, alertas, eventos e horários na tela principal são demonstrações, não dados reais. O render não localiza componentes. A busca é textual e local: cita trechos e páginas, mas não substitui a leitura do manual, procedimentos de segurança (LOTO) nem a autoridade operacional do terminal. Confira modelo, número de série, configuração e revisão antes de aplicar informações técnicas, especialmente tabelas de carga e catálogo de peças.

Respeite os termos de licença de cada documento e obtenha autorização antes de redistribuir manuais ou outros materiais de terceiros.

## Próximas etapas

1. Confirmar no porto os números de série e a configuração do LHM 01 (400), LHM 02 (320) e LHM 03 (550); ajustar a frota e o escopo dos documentos.
2. Obter os diagramas elétricos/hidráulicos dos LHM e validar a ligação `código E → identificador → componente → posição física`.
3. Acrescentar OCR no dispositivo para foto do monitor e relatório de erro em texto (o anexo de foto já existe).
4. Ativar a sincronização dos registros pelo Wi-Fi do porto quando houver backend.
5. Integrar um modelo 3D GLB somente com pinos validados em documentação/elevação no equipamento.
6. Avaliar telemetria apenas via integração autorizada pelo fabricante.
