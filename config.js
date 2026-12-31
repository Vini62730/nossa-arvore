// Estes códigos podem ficar públicos: só dizem qual é o projeto no Firebase.
// Quem protege os dados são as regras publicadas no servidor.
window.ARVORE_CONFIG = {
  apiKey: 'AIzaSyDHsxLCFINt_n5bD8DHREqC9YDv4PzrfTs',
  authDomain: 'nossa-arvore-b0ef2.firebaseapp.com',
  projectId: 'nossa-arvore-b0ef2',
  storageBucket: 'nossa-arvore-b0ef2.firebasestorage.app',
  messagingSenderId: '422518068541',
  appId: '1:422518068541:web:a860b53a736cce117a6154',
};

// Código da pessoa por quem a árvore começa ao abrir. Se ela não existir na árvore aberta, o site escolhe sozinho.
window.ARVORE_INICIO = 'vpq7tzt5e';

// Famílias do menu Famílias. Cada uma começa na pessoa indicada pelo código. p2 é o segundo lado, quando a família tem dois.
window.ARVORE_FAMILIAS = [
  { nome: 'Soares Branco', p: 'vpq7tzt5e' },
  { nome: 'Carvalho', p: 'xpg79k7uf' },
  { nome: 'Boaventura Barbosa', p: 'na54rmn4u', p2: 'hz7d6kggy' },
  { nome: 'Almeida', p: 'e9ywgr2wz' },
];
