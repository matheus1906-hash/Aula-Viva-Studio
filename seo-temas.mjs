/**
 * Guias públicos para o que os professores mais procuram nos buscadores.
 * Texto original do AulaViva Studio. Cada guia lista modelos reais da plataforma (filtro) e leva para a criação.
 */
export const TEMAS = [
  {
    s: "gerador-de-atividades-com-ia", t: "Gerador de atividades com IA para professores",
    q: "gerador de atividades com IA, criar atividade com inteligência artificial",
    intro: "Crie atividades completas em minutos: escolha o ano, o componente e a habilidade da BNCC, diga o tema e a inteligência artificial escreve enunciados, textos de apoio, questões e gabarito, bloco a bloco, enquanto você acompanha.",
    passos: ["Escolha o tipo de material (atividade, lista, prova, apostila, plano de aula ou projeto).", "Selecione o ano, o componente curricular e de 1 a 4 habilidades da BNCC.", "Descreva o tema e o nível da turma; a IA escreve ao vivo e você pode pedir ajustes.", "Revise no editor e baixe em PDF interativo, Word ou PowerPoint, com versão do aluno e gabarito."],
    filtro: (m) => /atividade/i.test(m.kind),
    faq: [["A atividade segue a BNCC?", "Sim. A IA trabalha somente dentro das habilidades escolhidas e coloca o código e o texto oficial da habilidade no material."], ["Posso editar o que a IA escreveu?", "Sim. Tudo abre em um editor com prévia do aluno e do professor: troque textos, questões, imagens e a ordem dos blocos."], ["Preciso instalar algo?", "Não. Funciona no navegador do computador, do tablet e do celular."]]
  },
  {
    s: "plano-de-aula-bncc", t: "Plano de aula pronto e alinhado à BNCC",
    q: "plano de aula BNCC pronto, modelo de plano de aula",
    intro: "Monte planos de aula com objetivos, habilidades da BNCC, conteúdos, metodologia, recursos, etapas com tempo previsto, avaliação e adaptações para estudantes com necessidades específicas. Comece de um modelo pronto ou peça à IA um plano novo para a sua turma.",
    passos: ["Abra um modelo de plano de aula ou escolha \"Plano de aula\" na criação com IA.", "Informe ano, componente, habilidades da BNCC, duração da aula e perfil da turma.", "Ajuste etapas, recursos e avaliação no editor.", "Baixe em Word ou PDF para entregar à coordenação, ou compartilhe por link."],
    filtro: (m) => /plano/i.test(m.kind),
    faq: [["O plano traz o código da habilidade?", "Sim, com o código (por exemplo EF05MA08) e o texto oficial da BNCC."], ["Serve para planejamento semanal ou bimestral?", "Sim. A agenda do AulaViva organiza as aulas da semana e você pode criar sequências didáticas com várias aulas."]]
  },
  {
    s: "criar-prova-online-com-gabarito", t: "Criar prova online com gabarito automático",
    q: "criar prova online, gerador de provas, avaliação com gabarito",
    intro: "Elabore avaliações com questões de múltipla escolha, verdadeiro ou falso, lacunas, associação e dissertativas. O AulaViva gera a versão do aluno, sem respostas, e a versão do professor, com gabarito e critérios de correção.",
    passos: ["Escolha \"Avaliação / Prova\" e as habilidades da BNCC que serão avaliadas.", "Defina a quantidade e os tipos de questão e o nível de dificuldade.", "Revise as questões, embaralhe e ajuste o valor de cada uma.", "Baixe a prova do aluno e o gabarito em PDF ou Word."],
    filtro: (m) => /prova|avalia/i.test(m.kind),
    faq: [["Dá para fazer prova adaptada?", "Sim. Peça uma versão com linguagem simplificada, fonte ampliada ou menos questões para estudantes com necessidades específicas."], ["A prova pode ser respondida no computador?", "Sim. O PDF interativo tem campos para o estudante responder na tela."]]
  },
  {
    s: "lista-de-exercicios-para-imprimir", t: "Lista de exercícios pronta para imprimir",
    q: "lista de exercícios para imprimir, exercícios com gabarito",
    intro: "Listas de exercícios organizadas por habilidade, com dificuldade crescente e gabarito no final. Ideal para fixação, recuperação e tarefa de casa.",
    passos: ["Escolha um modelo de lista ou peça uma nova à IA.", "Indique o conteúdo, o ano e quantos exercícios deseja.", "Revise e baixe em PDF para imprimir ou mande o link para a turma."],
    filtro: (m) => /lista/i.test(m.kind),
    faq: [["As listas têm gabarito?", "Sim. O gabarito sai separado, na versão do professor."]]
  },
  {
    s: "apostila-pronta-bncc", t: "Apostila pronta e editável alinhada à BNCC",
    q: "apostila pronta, apostila para imprimir, material didático BNCC",
    intro: "Apostilas com explicação do conteúdo, exemplos, imagens com fonte, boxes de curiosidade, atividades e glossário. Edite à vontade e exporte em PDF interativo, Word ou PowerPoint.",
    passos: ["Escolha \"Apostila\" e as habilidades da BNCC.", "Defina o tema, o número de páginas e se quer questões.", "Acompanhe a IA escrevendo e ajuste no editor.", "Baixe ou compartilhe por link."],
    filtro: (m) => /apostila/i.test(m.kind),
    faq: [["As imagens têm direitos autorais?", "A plataforma busca imagens com licença aberta e coloca o crédito na legenda."]]
  },
  {
    s: "caca-palavras-para-imprimir", t: "Caça-palavras e cruzadinha para imprimir",
    q: "caça-palavras para imprimir, cruzadinha pronta, gerador de caça-palavras",
    intro: "Gere caça-palavras, cruzadinhas, contas, sílabas, ligue os pontos e outros passatempos educativos com as palavras do seu conteúdo. Pronto para imprimir em segundos, com gabarito.",
    passos: ["Abra Atividades prontas para imprimir.", "Escolha o tipo (caça-palavras, cruzadinha, contas, sílabas e outros).", "Digite as palavras ou o tema e o tamanho da grade.", "Imprima ou baixe em PDF com o gabarito."],
    filtro: (m) => /jogo|desafio|passatempo|caça|cruz/i.test(m.kind + " " + m.title),
    faq: [["Posso usar as palavras da minha aula?", "Sim. Você digita a lista de palavras ou um tema e a grade é montada automaticamente."]]
  },
  {
    s: "atividades-educacao-infantil", t: "Atividades para Educação Infantil (BNCC)",
    q: "atividades educação infantil para imprimir, campos de experiência",
    intro: "Propostas para creche e pré-escola organizadas pelos campos de experiência e objetivos de aprendizagem da BNCC: coordenação motora, linguagem oral, números, cores, natureza, identidade e convivência.",
    passos: ["Escolha o grupo etário (bebês, crianças bem pequenas ou crianças pequenas).", "Selecione o campo de experiência e os objetivos de aprendizagem.", "Peça uma atividade lúdica, com imagens e orientações para a professora."],
    filtro: (m) => /infantil/i.test(m.level),
    faq: [["Usa os códigos da Educação Infantil?", "Sim, como EI03ET04, com o texto oficial do objetivo de aprendizagem."]]
  },
  {
    s: "atividades-de-alfabetizacao", t: "Atividades de alfabetização e letramento",
    q: "atividades de alfabetização para imprimir, consciência fonológica",
    intro: "Atividades de consciência fonológica, sílabas, formação de palavras, leitura de pequenos textos e produção escrita para o 1º e o 2º ano, alinhadas às habilidades de Língua Portuguesa da BNCC.",
    passos: ["Escolha Língua Portuguesa, 1º ou 2º ano e as habilidades de alfabetização.", "Peça atividades com sílabas, rimas, palavras e imagens.", "Imprima ou use o PDF interativo."],
    filtro: (m) => /portugu/i.test(m.subject) && /(1º|2º|infantil|anos iniciais)/i.test(m.level),
    faq: [["Tem atividade de sílabas pronta?", "Sim. Em Atividades prontas para imprimir há geradores de sílabas e palavras."]]
  },
  {
    s: "atividades-de-matematica", t: "Atividades de Matemática prontas (BNCC)",
    q: "atividades de matemática para imprimir, exercícios de matemática BNCC",
    intro: "Números, operações, frações, geometria, grandezas e medidas, probabilidade e estatística, álgebra: atividades e listas de Matemática do 1º ano ao Ensino Médio com gabarito.",
    passos: ["Escolha Matemática, o ano e as habilidades.", "Peça uma lista, atividade ou prova; a IA cria problemas contextualizados.", "Use o gerador de contas para treino rápido."],
    filtro: (m) => /matem/i.test(m.subject),
    faq: [["Tem gerador de contas?", "Sim. Gera folhas de adição, subtração, multiplicação e divisão no nível escolhido, com gabarito."]]
  },
  {
    s: "atividades-de-lingua-portuguesa", t: "Atividades de Língua Portuguesa prontas (BNCC)",
    q: "atividades de português para imprimir, interpretação de texto",
    intro: "Interpretação de texto, gramática, ortografia, gêneros textuais e produção de texto, com textos originais e questões alinhadas à BNCC.",
    passos: ["Escolha Língua Portuguesa, o ano e as habilidades.", "Peça interpretação de texto, gramática ou produção textual.", "Revise e baixe com gabarito."],
    filtro: (m) => /portugu/i.test(m.subject),
    faq: [["Os textos são originais?", "Sim. A IA escreve textos novos ou você pode usar livros em domínio público da biblioteca."]]
  },
  {
    s: "atividades-de-ciencias-historia-geografia", t: "Atividades de Ciências, História e Geografia",
    q: "atividades de ciências para imprimir, atividades de história, atividades de geografia",
    intro: "Materiais de Ciências, História e Geografia com textos, mapas, imagens com fonte, linhas do tempo e questões, do Ensino Fundamental ao Ensino Médio.",
    passos: ["Escolha o componente, o ano e as habilidades da BNCC.", "Peça apostila, atividade ou roteiro de estudo.", "A pesquisa de imagens coloca o crédito automaticamente."],
    filtro: (m) => /ci[êe]ncias|hist[óo]ria|geografia/i.test(m.subject),
    faq: [["Tem mapas e linhas do tempo?", "Sim. O editor tem blocos de imagem, fluxograma, linha do tempo e tabela."]]
  },
  {
    s: "criar-slides-para-aula", t: "Criar slides para aula com IA",
    q: "criar slides para aula, apresentação para aula, slides com IA",
    intro: "Transforme qualquer tema ou material em slides com layout profissional: mais de 50 animações de entrada, 35 transições, formas, adesivos e modelos. Apresente direto do navegador ou exporte para PowerPoint, Google Slides, Canva, PDF, imagens ou vídeo.",
    passos: ["Abra o estúdio de slides e escolha um modelo ou peça à IA.", "Ajuste textos, imagens, animações e transições.", "Apresente em tela cheia ou exporte em PowerPoint, PDF, PNG, MP4 e outros formatos."],
    filtro: () => false,
    faq: [["Exporta para PowerPoint e Canva?", "Sim. Há exportação para PowerPoint (.pptx) editável, versões para Canva, Google Slides e Keynote, PDF, imagens, vídeo e HTML."], ["Dá para mandar por link?", "Sim. Gere um link público ou privado; quem recebe assiste sem precisar de conta."]]
  },
  {
    s: "video-animado-para-aula", t: "Vídeo animado para aula, feito em minutos",
    q: "vídeo animado para aula, criar animação educativa, vídeo para crianças",
    intro: "Crie vídeos animados com personagens, cenários, falas, legendas e narração para apresentar um conteúdo, contar uma história ou abrir um projeto. Exporte em vídeo para passar na sala ou mandar para as famílias.",
    passos: ["Abra o estúdio de animação e descreva a história ou o conteúdo.", "Escolha personagens, cenários e o tom da narração.", "Ajuste as cenas e exporte o vídeo."],
    filtro: () => false,
    faq: [["Precisa saber editar vídeo?", "Não. Você descreve o que quer e ajusta as cenas em uma linha do tempo simples."]]
  },
  {
    s: "livros-dominio-publico-para-ler-online", t: "Livros em domínio público para ler online grátis",
    q: "livros domínio público, ler livros grátis online, clássicos da literatura",
    intro: "Mais de 550 livros em domínio público, separados por disciplina, para ler direto no navegador: Machado de Assis, José de Alencar, Lima Barreto, Aluísio Azevedo, literatura infantil, clássicos em inglês e espanhol, Ciências, História e Filosofia. Cada livro tem referência ABNT pronta.",
    passos: ["Abra a Biblioteca e busque pelo título, autor ou disciplina.", "Leia na plataforma, com marcador e ajuste de fonte.", "Copie a referência ABNT ou crie uma atividade sobre o livro."],
    filtro: () => false, livros: true,
    faq: [["Os livros são gratuitos?", "Sim. São obras em domínio público ou com licença aberta."], ["Posso criar atividade sobre o livro?", "Sim. Do próprio livro, peça à IA uma atividade de leitura alinhada à BNCC."]]
  },
  {
    s: "compartilhar-material-por-link", t: "Compartilhar material didático por link",
    q: "compartilhar atividade por link, mandar material para alunos",
    intro: "Em vez de baixar o arquivo e mandar pelo WhatsApp, gere um link do material ou dos slides. Você escolhe se o link é privado (só quem recebe) ou público (aparece em Projetos públicos), e acompanha as visualizações.",
    passos: ["No editor ou nos slides, toque em Compartilhar.", "Escolha privado ou público e se outras pessoas podem fazer uma cópia.", "Envie por WhatsApp, Telegram, e-mail, Google Classroom ou QR code."],
    filtro: () => false,
    faq: [["Quem recebe precisa de conta?", "Não. O material abre direto no navegador."]]
  }
];
