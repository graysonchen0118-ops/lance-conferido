// Itens que aparecem toda semana em pregão de prefeitura, hospital e escola.
export interface Produto {
  chave: string;
  descricao: string;
  unidade: string;
  estimado: number;
  decremento: number;
  qtd: [number, number];
  objeto: string;
}

export const PRODUTOS: Produto[] = [
  { chave: "luvas", descricao: "Luva de procedimento nitrílica, tamanho M, caixa com 100", unidade: "caixa", estimado: 32.9, decremento: 0.05, qtd: [400, 3000], objeto: "material médico-hospitalar" },
  { chave: "seringas", descricao: "Seringa descartável 5 ml com agulha 25 x 7", unidade: "unidade", estimado: 0.58, decremento: 0.01, qtd: [20000, 120000], objeto: "material médico-hospitalar" },
  { chave: "mascaras", descricao: "Máscara cirúrgica tripla com elástico, caixa com 50", unidade: "caixa", estimado: 14.8, decremento: 0.05, qtd: [300, 2500], objeto: "material médico-hospitalar" },
  { chave: "gaze", descricao: "Compressa de gaze 7,5 x 7,5 cm, 13 fios, pacote com 10", unidade: "pacote", estimado: 1.95, decremento: 0.01, qtd: [5000, 40000], objeto: "material médico-hospitalar" },
  { chave: "alcool", descricao: "Álcool etílico 70% em gel, frasco de 500 ml", unidade: "frasco", estimado: 9.7, decremento: 0.02, qtd: [600, 6000], objeto: "material de higiene e limpeza" },
  { chave: "papel", descricao: "Papel sulfite A4 75 g/m², resma com 500 folhas", unidade: "resma", estimado: 27.4, decremento: 0.05, qtd: [800, 9000], objeto: "material de expediente" },
  { chave: "cadernos", descricao: "Caderno universitário 10 matérias, 200 folhas", unidade: "unidade", estimado: 16.9, decremento: 0.05, qtd: [1500, 12000], objeto: "material escolar" },
  { chave: "toner", descricao: "Cartucho de tinta para impressora, kit com 4 cores", unidade: "kit", estimado: 189, decremento: 0.5, qtd: [40, 400], objeto: "suprimentos de informática" },
  { chave: "notebook", descricao: "Notebook 15,6 polegadas, 16 GB de memória, SSD 512 GB", unidade: "unidade", estimado: 4380, decremento: 10, qtd: [10, 120], objeto: "equipamentos de informática" },
  { chave: "cadeira", descricao: "Cadeira giratória com braços, espaldar médio", unidade: "unidade", estimado: 689, decremento: 2, qtd: [20, 260], objeto: "mobiliário" },
  { chave: "arroz", descricao: "Feijão carioca tipo 1, pacote de 1 kg", unidade: "pacote", estimado: 8.9, decremento: 0.05, qtd: [1000, 14000], objeto: "gêneros alimentícios para a merenda escolar" },
  { chave: "limpeza", descricao: "Borrifador com gatilho, 500 ml", unidade: "unidade", estimado: 6.9, decremento: 0.02, qtd: [60, 600], objeto: "material de higiene e limpeza" },
  { chave: "lampada", descricao: "Lâmpada LED bulbo 12 W, base E27", unidade: "unidade", estimado: 11.4, decremento: 0.05, qtd: [500, 6000], objeto: "material elétrico" },
  { chave: "pneu", descricao: "Pneu 175/70 R14 para frota leve", unidade: "unidade", estimado: 389, decremento: 1, qtd: [40, 320], objeto: "pneus para a frota" },
  { chave: "uniforme", descricao: "Camiseta escolar em malha PV, manga curta", unidade: "unidade", estimado: 23.5, decremento: 0.05, qtd: [2000, 16000], objeto: "uniformes escolares" },
];

export const GRUPOS: string[][] = [
  ["luvas", "seringas", "mascaras", "gaze", "alcool"],
  ["papel", "cadernos", "toner"],
  ["notebook", "toner"],
  ["cadeira"],
  ["arroz"],
  ["limpeza", "alcool"],
  ["lampada"],
  ["pneu"],
  ["uniforme", "cadernos"],
];

export const ORGAOS = [
  "Secretaria Municipal de Saúde",
  "Hospital Municipal de Urgência",
  "Secretaria Municipal de Educação",
  "Consórcio Intermunicipal de Saúde do Vale",
  "Fundo Municipal de Saúde",
  "Instituto Federal, campus Sul",
  "Câmara Municipal",
  "Serviço Autônomo de Água e Esgoto",
  "Secretaria Municipal de Administração",
  "Hospital Universitário Estadual",
  "Secretaria Municipal de Assistência Social",
  "Guarda Civil Municipal",
  "Secretaria Municipal de Obras",
  "Policlínica Regional",
];

export const FALAS = {
  abertura: (n: string) => `Bom dia, senhores licitantes. Daremos início à sessão pública do pregão eletrônico ${n}.`,
  intervalo: (i: number, d: string) => `Item ${i} em fase de lances. O intervalo mínimo entre lances é de ${d}.`,
  sistemaProrroga: (i: number) => `O item ${i} entrou em prorrogação automática.`,
  sistemaEncerra: (i: number) => `Encerrada a etapa de lances do item ${i}.`,
  analise: () => "Senhores, estamos analisando as propostas na ordem de classificação. Peço que permaneçam conectados.",
  documentos: (i: number) => `Para o item ${i}, solicito ao fornecedor melhor classificado o envio da proposta ajustada pelo sistema.`,
  suspende: () => "A sessão será suspensa e retomada amanhã, às 9h, neste mesmo chat.",
  retoma: () => "Bom dia. Retomamos a sessão para a análise de aceitação dos itens.",
  aceito: (i: number) => `Item ${i} aceito. Passamos à análise de habilitação.`,
  diligencia: (i: number) => `Item ${i}: será feita diligência sobre a marca ofertada. Aguardem.`,
  agradece: () => "Agradeço a participação de todos. A ata será publicada no sistema.",
  aviso: () => "Lembro que as mensagens deste chat têm valor de comunicação oficial da sessão.",
};
