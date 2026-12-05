export type AtlasEntry = {
  id: string;
  zh: string;
  es: string;
  x: number;
  y: number;
  zone: [string, string];
  note: [string, string];
};

export const palmEntries: AtlasEntry[] = [
  { id:'sky', zh:'天纹', es:'Pliegue del cielo', x:55, y:47, zone:['指根下方、靠指侧的横向掌褶','Pliegue transversal más cercano a los dedos'], note:['《论掌纹》把三条主纹中的上画配为「天」。不同手掌上的横纹可能相连。','Sobre los pliegues de la palma asocia el trazo superior con el cielo. Los pliegues pueden unirse.'] },
  { id:'people', zh:'人纹', es:'Pliegue humano', x:55, y:60, zone:['掌心中部的横向或斜向掌褶','Pliegue transversal u oblicuo de la mitad de la palma'], note:['原文以中画配「人」。本图用现代轮廓辅助定位，方向和长度因人而异。','El texto asocia el trazo central con lo humano. La posición dibujada es esquemática.'] },
  { id:'earth', zh:'地纹', es:'Pliegue de la tierra', x:35, y:69, zone:['从拇指侧向腕部弯曲的掌褶','Pliegue curvo que rodea la base del pulgar'], note:['原文以下画配「地」。图示沿拇指根部取弧，便于辨识。','El texto asocia el trazo inferior con la tierra. El esquema marca el arco cerca del pulgar.'] },
  { id:'center', zh:'掌心明堂', es:'Mingtang de la palma', x:57, y:73, zone:['掌心中央的区域','Zona central de la palma'], note:['《玉掌图》在八个方位之外另列「中央明堂」。这里展示区域位置。','El Diagrama de la palma de jade distingue el centro de los ocho sectores que lo rodean.'] },
  { id:'wrist', zh:'腕纹 · 玉钏纹', es:'Pliegue de la muñeca', x:52, y:91, zone:['手掌与腕部交界','Unión entre la palma y la muñeca'], note:['《论手背纹》用「玉钏纹」描述周绕腕部的纹。掌侧与背侧可分别观察。','El tratado llama «brazalete de jade» al pliegue que rodea la muñeca. Puede observarse por ambas caras.'] },
];

export const faceThirds: AtlasEntry[] = [
  { id:'upper', zh:'上停', es:'Tercio superior', x:50, y:26, zone:['发际至眉部','Desde el nacimiento del cabello hasta las cejas'], note:['三停按纵向划分。发际位置因人而异，图中线条只标示大致范围。','Las tres secciones dividen el rostro verticalmente. El nacimiento del cabello varía de una persona a otra.'] },
  { id:'middle', zh:'中停', es:'Tercio medio', x:50, y:50, zone:['眉部至鼻下','Desde las cejas hasta la base de la nariz'], note:['以眉部和鼻下作为图谱的分界。古籍里的中停也联系鼻、颧等名称。','El atlas usa las cejas y la base de la nariz como referencias. Los textos también nombran la nariz y los pómulos.'] },
  { id:'lower', zh:'下停', es:'Tercio inferior', x:50, y:73, zone:['鼻下至下巴','Desde la base de la nariz hasta el mentón'], note:['古籍图谱把口、颏等归在下部。示意图供查阅术语。','En los atlas históricos la boca y el mentón forman parte de la sección inferior.'] },
];

export const facePalaces: AtlasEntry[] = [
  { id:'life', zh:'命宫', es:'Palacio Ming', x:50, y:41, zone:['两眉之间、山根之上','Entre las cejas, por encima de la raíz nasal'], note:['两眉之间又称印堂。图中和下方的山根分开标注。','La zona también se denomina Yintang. El atlas la distingue de la raíz nasal.'] },
  { id:'wealth', zh:'财帛宫', es:'Palacio Caibo', x:50, y:65, zone:['鼻部，古籍称准头','Nariz, con referencia a la punta'], note:['准头指鼻尖一带。可与鼻梁上端的山根对照。','Zhuntou designa la punta nasal. Se distingue de la raíz, en el extremo superior del puente.'] },
  { id:'siblings', zh:'兄弟宫', es:'Palacio Xiongdi', x:36, y:38, zone:['两眉','Las dos cejas'], note:['图中用单侧标记指示双侧部位。','Un marcador representa esta zona bilateral.'] },
  { id:'property', zh:'田宅宫', es:'Palacio Tianzhai', x:63, y:47, zone:['两眼','Ambos ojos'], note:['卷 631《十二宫诀》指两眼。同卷另载「田宅宫论」，部位和说法有别。','La fórmula de los doce palacios sitúa aquí ambos ojos. El mismo tomo conserva otra descripción de esta zona.'] },
  { id:'family', zh:'男女宫', es:'Palacio Nannü', x:37, y:55, zone:['两眼下，称泪堂','Debajo de los ojos, en la zona llamada Leitang'], note:['传统称「男女」。图谱只展示这处旧称和定位。','Nannü es el nombre histórico de la zona, localizada en el esquema.'] },
  { id:'servants', zh:'奴仆宫', es:'Palacio Nupu', x:50, y:86, zone:['地阁，即下巴一带','Digè, zona del mentón'], note:['保留古籍用词，便于检索。该名称反映旧时的等级关系。','El nombre original refleja una jerarquía social de su época y se conserva para consultar la fuente.'] },
  { id:'partner', zh:'妻妾宫', es:'Palacio Qiqie', x:26, y:48, zone:['眼尾外侧，古称鱼尾','Parte exterior de los ojos, llamada Yuwei'], note:['保留古籍名。图中用左侧位置表示双侧眼尾。','Se conserva el nombre histórico. El lado izquierdo del esquema representa ambos extremos externos.'] },
  { id:'illness', zh:'疾厄宫', es:'Palacio Ji’e', x:50, y:52, zone:['山根，即鼻梁上端','Shangen, raíz del puente nasal'], note:['「疾厄」是历史名称。此处只展示定位和文献。','Ji’e es el nombre histórico de la zona. Aquí se muestra su ubicación en el documento.'] },
  { id:'travel', zh:'迁移宫', es:'Palacio Qianyi', x:72, y:32, zone:['眉外侧上方、两额角一带','Sobre el extremo externo de las cejas, cerca de las sienes'], note:['《十二宫诀》兼提眉角、天仓。和福德宫所用的天仓有交叠。','La fuente menciona el ángulo de la ceja y Tiancang, zona parcialmente compartida con Fude.'] },
  { id:'career', zh:'官禄宫', es:'Palacio Guanlu', x:50, y:23, zone:['额中，称中正','Zona central de la frente, llamada Zhongzheng'], note:['中正是额中的定位词，可与下方眉间的印堂区分。','Zhongzheng designa la parte central de la frente, por encima de Yintang.'] },
  { id:'virtue', zh:'福德宫', es:'Palacio Fude', x:30, y:26, zone:['天仓一带，兼看地阁','Zona Tiancang, también vinculada al mentón'], note:['原文兼说天仓、地阁。图中仅标出天仓示意点。','La fuente menciona también Digè. El marcador se coloca en Tiancang.'] },
  { id:'appearance', zh:'相貌宫', es:'Palacio Xiangmao', x:74, y:70, zone:['面部整体','Conjunto del rostro'], note:['原文联系五岳与三停；标记只是入口，表示全脸而非单个部位。','El texto remite a las tres secciones y las cinco montañas. El marcador abre la ficha de todo el rostro.'] },
];
