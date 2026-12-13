/* Acesso por código de licença (protótipo).
   A conferência é feita no servidor; aqui só ficam o código digitado e a data da última conferência. */
(function(){
var URL_API='https://xnpxvdwrbhfqhqdbmceh.supabase.co/functions/v1/etiqueta-licenca';
var K='ec-licenca',DIAS_OFFLINE=7,RECONFERIR_MIN=30;
var root=document.documentElement;
function ler(){try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return{}}}
function gravar(o){try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}}
function aparelhoId(){var s=ler();if(s.aparelho)return s.aparelho;
  var a=new Uint8Array(16);crypto.getRandomValues(a);var id=Array.from(a,function(x){return x.toString(16).padStart(2,'0')}).join('');
  s.aparelho=id;gravar(s);return id}
// ---- Dados da loja guardados por código (mesmos dados em todos os aparelhos) ----
var KS='ec-sync',_set=Storage.prototype.setItem,temporizador;
function lerSync(){try{return JSON.parse(localStorage.getItem(KS))||{t:{},sujo:{}}}catch(e){return{t:{},sujo:{}}}}
function gravarSync(o){try{_set.call(localStorage,KS,JSON.stringify(o))}catch(e){}}
Storage.prototype.setItem=function(k,v){_set.call(this,k,v);
  if(this===localStorage&&typeof k==='string'&&k.indexOf('pv-')===0){var sy=lerSync();sy.t[k]=Date.now();sy.sujo[k]=true;gravarSync(sy);agendar()}};
function agendar(){clearTimeout(temporizador);temporizador=setTimeout(function(){var s=ler();if(s.codigo&&s.ok)sincronizar(s.codigo)},2500)}
function recarregar(){var u=+sessionStorage.getItem('ec-rc')||0;if(Date.now()-u<30000)return;sessionStorage.setItem('ec-rc',Date.now());location.reload()}
// No iPhone/iPad o navegador e o ícone da tela inicial guardam dados separados; esta impressão
// (modelo de tela, sistema, fuso) deixa o servidor reconhecer que é o mesmo aparelho.
function c53(str,seed){var h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;for(var i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (h2>>>0).toString(16).padStart(8,'0')+(h1>>>0).toString(16).padStart(8,'0')}
function impressao(){var ua=navigator.userAgent||'';
  if(!(/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)))return null;
  var m=ua.match(/\(([^)]*)\)/),plat=m?m[1]:'',w=Math.min(screen.width,screen.height),h=Math.max(screen.width,screen.height),tz='';
  try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(e){}
  var base=[plat,w,h,window.devicePixelRatio||1,tz].join('|');return 'fp'+c53(base,1)+c53(base,2)}
function sincronizar(codigo,semRecarga){
  var sy=lerSync(),enviar={},enviados={},novas={};
  for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf('pv-')!==0)continue;
    if(sy.t[k]===undefined){sy.t[k]=1;sy.sujo[k]=true;novas[k]=true}
    if(sy.sujo[k]){enviar[k]={v:localStorage.getItem(k),t:sy.t[k]};enviados[k]=sy.t[k]}}
  gravarSync(sy);
  var corpo={acao:'sincronizar',codigo:codigo,aparelho:aparelhoId(),enviar:enviar},fp=impressao();if(fp)corpo.fp=fp;
  var txt=JSON.stringify(corpo);
  return fetch(URL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:txt,keepalive:txt.length<60000}).then(function(r){return r.json()}).then(function(r){
    if(!r.ok)return r;
    var sy2=lerSync(),aplicou=false,d=r.dados||{};
    Object.keys(enviados).forEach(function(k){if(sy2.t[k]===enviados[k])delete sy2.sujo[k]});
    Object.keys(d).forEach(function(k){var x=d[k];if(!x||typeof x.v!=='string')return;var tl=sy2.t[k]||0;
      if(x.t>tl||novas[k]){if(localStorage.getItem(k)!==x.v){_set.call(localStorage,k,x.v);aplicou=true}sy2.t[k]=x.t;delete sy2.sujo[k]}});
    gravarSync(sy2);r.aplicou=aplicou;
    if(aplicou&&!semRecarga)recarregar();
    return r});
}
var MSG={invalido:'Código não encontrado. Confira e tente de novo.',bloqueado:'Este código está bloqueado. Fale com quem vendeu o acesso.',vencido:'Este código venceu. Fale com quem vendeu o acesso.',
  limite:'Este código já está liberado no número máximo de aparelhos.',muitas:'Muitas tentativas. Espere alguns minutos.',erro:'Não deu certo agora. Tente de novo em instantes.'};
var PMSG={nome:'Digite seu nome.',whatsapp:'Confira o WhatsApp: precisa do DDD, por exemplo (11) 99999-8888.',email:'Confira o e-mail ou deixe em branco.',muitas:'Muitos pedidos. Tente de novo mais tarde.',erro:'Não deu certo agora. Tente de novo em instantes.'};
function trancar(){root.classList.add('ec-trava');mostrar()}
function liberar(){root.classList.remove('ec-trava');var g=document.getElementById('ec-gate');if(g)g.remove()}
var st=ler();
var agora=Date.now();
if(st.codigo&&st.ok&&agora-st.ok<DIAS_OFFLINE*864e5){
  // Abre na hora (sem piscar a tela de código), mas confere no servidor sempre que abrir.
  // Sem internet, segue valendo até o prazo offline; com internet, código apagado ou bloqueado trava.
  reconferir(st.codigo);
}else trancar();
document.addEventListener('visibilitychange',function(){var s=ler();if(!s.codigo)return;
  if(document.visibilityState==='visible'){if(Date.now()-(s.ok||0)>RECONFERIR_MIN*6e4)reconferir(s.codigo)}
  else{var sy=lerSync();if(Object.keys(sy.sujo).length)sincronizar(s.codigo).catch(function(){})}});
function reconferir(codigo){
  sincronizar(codigo).then(function(r){
    var s=ler();
    if(r.ok){s.ok=Date.now();s.nome=r.nome;gravar(s);if(root.classList.contains('ec-trava'))liberar()}
    else if(r.motivo&&r.motivo!=='erro'&&r.motivo!=='muitas'){delete s.ok;delete s.codigo;gravar(s);trancar();aviso(MSG[r.motivo]||'')}
  }).catch(function(){/* sem internet: segue valendo até o prazo offline */});
}
function aviso(t){var e=document.getElementById('ec-msg');if(e)e.textContent=t}
function mostrar(){
  function montar(){
    if(document.getElementById('ec-gate'))return;
    var d=document.createElement('div');d.id='ec-gate';
    d.innerHTML='<form id="ec-form" autocomplete="off"><img src="logo.svg" alt="" width="64" height="64"><h1>Etiqueta Certa</h1>'+
      '<p>Digite o código de acesso que você recebeu.</p>'+
      '<input id="ec-cod" placeholder="ETQ-XXXX-XXXX" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="20" aria-label="Código de acesso">'+
      '<button id="ec-btn" type="submit">Entrar</button><p id="ec-msg" role="alert"></p>'+
      '<button id="ec-pedir" type="button" class="ec-sec">Não tenho código: solicitar acesso</button></form>'+
      '<form id="ec-pform" autocomplete="on" hidden><img src="logo.svg" alt="" width="64" height="64"><h1>Solicitar acesso</h1>'+
      '<p>Deixe seus dados. Quando o acesso for liberado, você recebe o código pelo WhatsApp.</p>'+
      '<input class="ec-txt" id="ec-pn" name="name" placeholder="Seu nome" maxlength="80" autocomplete="name" aria-label="Seu nome" required>'+
      '<input class="ec-txt" id="ec-pw" name="tel" type="tel" inputmode="tel" placeholder="WhatsApp com DDD" maxlength="20" autocomplete="tel" aria-label="WhatsApp com DDD" required>'+
      '<input class="ec-txt" id="ec-pe" name="email" type="email" placeholder="E-mail (opcional)" maxlength="120" autocomplete="email" aria-label="E-mail (opcional)">'+
      '<button id="ec-pbtn" type="submit">Enviar pedido</button><p id="ec-pmsg" role="alert"></p>'+
      '<button id="ec-voltar" type="button" class="ec-sec">Voltar</button></form>';
    document.body.appendChild(d);
    var inp=document.getElementById('ec-cod'),btn=document.getElementById('ec-btn');
    inp.addEventListener('input',function(){var v=inp.value.toUpperCase().replace(/[^A-Z0-9]/g,'');
      if(v.indexOf('ETQ')===0)v=v.slice(3);v=v.slice(0,8);inp.value='ETQ-'+v.slice(0,4)+(v.length>4?'-'+v.slice(4):'');if(!v)inp.value=''});
    document.getElementById('ec-form').addEventListener('submit',function(ev){
      ev.preventDefault();var codigo=inp.value;if(codigo.length<13){aviso(MSG.invalido);return}
      btn.disabled=true;btn.textContent='Conferindo...';aviso('');
      sincronizar(codigo,true).then(function(r){
        if(r.ok){var s=ler();s.codigo=codigo;s.ok=Date.now();s.nome=r.nome;gravar(s);liberar();if(r.aplicou)recarregar()}
        else aviso(MSG[r.motivo]||MSG.erro)
      }).catch(function(){aviso('Sem conexão com a internet. Conecte e tente de novo.')})
      .then(function(){btn.disabled=false;btn.textContent='Entrar'});
    });
    inp.focus();
    var f1=document.getElementById('ec-form'),f2=document.getElementById('ec-pform');
    function pmsg(t){document.getElementById('ec-pmsg').textContent=t}
    document.getElementById('ec-pedir').addEventListener('click',function(){f1.hidden=true;f2.hidden=false;document.getElementById('ec-pn').focus()});
    document.getElementById('ec-voltar').addEventListener('click',function(){f2.hidden=true;f1.hidden=false;inp.focus()});
    f2.addEventListener('submit',function(ev){ev.preventDefault();var b=document.getElementById('ec-pbtn');b.disabled=true;pmsg('');
      fetch(URL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao:'solicitar',nome:document.getElementById('ec-pn').value,whatsapp:document.getElementById('ec-pw').value,email:document.getElementById('ec-pe').value})})
       .then(function(r){return r.json()}).then(function(r){
         if(r.ok){f2.innerHTML='<h1>Pedido enviado</h1><p>Assim que o acesso for liberado, você recebe o código pelo WhatsApp que informou.</p><button type="button" class="ec-sec" id="ec-fim">Já tenho o código</button>';
           document.getElementById('ec-fim').addEventListener('click',function(){location.reload()})}
         else pmsg(PMSG[r.motivo]||PMSG.erro)})
       .catch(function(){pmsg('Sem conexão com a internet. Conecte e tente de novo.')}).then(function(){b.disabled=false});
    });
  }
  if(document.body)montar();else document.addEventListener('DOMContentLoaded',montar);
}
window.addEventListener('online',function(){var s=ler();if(s.codigo)reconferir(s.codigo)});
})();
