// Fotos do Unsplash (licença livre). Ids conferidos numa folha de contato antes do uso.
export const FOTOS: Record<string, { id: string; alt: string }> = {
  luvas: { id: "photo-1585417238564-fcdf0b69535f", alt: "Luvas de procedimento azuis" },
  seringas: { id: "photo-1592997372159-c00da1b3c6e4", alt: "Seringas descartáveis" },
  mascaras: { id: "photo-1614290501125-d72aeb735c10", alt: "Máscaras cirúrgicas" },
  gaze: { id: "photo-1585036929642-7c366129ca43", alt: "Gaze e curativos" },
  alcool: { id: "photo-1647661634578-de769e2c3ed8", alt: "Frasco de álcool com bomba" },
  papel: { id: "photo-1516409590654-e8d51fc2d25c", alt: "Pilha de papel sulfite" },
  cadernos: { id: "photo-1566869112473-77c4fb94359c", alt: "Cadernos escolares" },
  toner: { id: "photo-1706895040634-62055892cbbb", alt: "Cartuchos de tinta numa impressora" },
  notebook: { id: "photo-1778157781167-07e0a5d5c82f", alt: "Notebook aberto sobre a mesa" },
  cadeira: { id: "photo-1589779256250-a8743f78f4af", alt: "Cadeira de escritório" },
  arroz: { id: "photo-1790438716406-0bf98fdab808", alt: "Sacas de feijão e grãos" },
  limpeza: { id: "photo-1626379481874-3dc5678fa8ca", alt: "Borrifadores de limpeza" },
  lampada: { id: "photo-1674659719067-8735479ba10c", alt: "Lâmpada LED bulbo" },
  pneu: { id: "photo-1527266258038-6ae3e089a609", alt: "Pneus novos" },
  uniforme: { id: "photo-1562157873-818bc0726f68", alt: "Camisetas dobradas, branca e azul-marinho" },
  mesa: { id: "photo-1681164315014-06bf36b2597a", alt: "Pessoa trabalhando diante de dois monitores" },
};

export const urlFoto = (k: string, w: number, h: number) => `https://images.unsplash.com/${FOTOS[k]?.id || FOTOS.mesa.id}?w=${w}&h=${h}&fit=crop&q=72&auto=format`;
