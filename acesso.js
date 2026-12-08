/* Acesso por código de licença (protótipo).
   A conferência é feita no servidor; aqui só ficam o código digitado e a data da última conferência. */
(function(){
var URL_API='https://xnpxvdwrbhfqhqdbmceh.supabase.co/functions/v1/etiqueta-licenca';
var K='ec-licenca',DIAS_OFFLINE=7,RECONFERIR_HORAS=12;
var root=document.documentElement;
function ler(){try{return JSON.parse(localStorage.getItem(K))||{}}catch(e){return{}}}
function gravar(o){try{localStorage.setItem(K,JSON.stringify(o))}catch(e){}}
function aparelhoId(){var s=ler();if(s.aparelho)return s.aparelho;
  var a=new Uint8Array(16);crypto.getRandomValues(a);var id=Array.from(a,function(x){return x.toString(16).padStart(2,'0')}).join('');
  s.aparelho=id;gravar(s);return id}
function chamar(codigo){
  return fetch(URL_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({codigo:codigo,aparelho:aparelhoId()})}).then(function(r){return r.json()});
}
var MSG={invalido:'Código não encontrado. Confira e tente de novo.',bloqueado:'Este código está bloqueado. Fale com quem vendeu o acesso.',vencido:'Este código venceu. Fale com quem vendeu o acesso.',
  limite:'Este código já está liberado no número máximo de aparelhos.',muitas:'Muitas tentativas. Espere alguns minutos.',erro:'Não deu certo agora. Tente de novo em instantes.'};
function trancar(){root.classList.add('ec-trava');mostrar()}
function liberar(){root.classList.remove('ec-trava');var g=document.getElementById('ec-gate');if(g)g.remove()}
var st=ler();
var agora=Date.now();
if(st.codigo&&st.ok&&agora-st.ok<DIAS_OFFLINE*864e5){
  if(agora-st.ok>RECONFERIR_HORAS*36e5)reconferir(st.codigo);
}else trancar();
function reconferir(codigo){
  chamar(codigo).then(function(r){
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
      '<button id="ec-btn" type="submit">Entrar</button><p id="ec-msg" role="alert"></p></form>';
    document.body.appendChild(d);
    var inp=document.getElementById('ec-cod'),btn=document.getElementById('ec-btn');
    inp.addEventListener('input',function(){var v=inp.value.toUpperCase().replace(/[^A-Z0-9]/g,'');
      if(v.indexOf('ETQ')===0)v=v.slice(3);v=v.slice(0,8);inp.value='ETQ-'+v.slice(0,4)+(v.length>4?'-'+v.slice(4):'');if(!v)inp.value=''});
    document.getElementById('ec-form').addEventListener('submit',function(ev){
      ev.preventDefault();var codigo=inp.value;if(codigo.length<13){aviso(MSG.invalido);return}
      btn.disabled=true;btn.textContent='Conferindo...';aviso('');
      chamar(codigo).then(function(r){
        if(r.ok){var s=ler();s.codigo=codigo;s.ok=Date.now();s.nome=r.nome;gravar(s);liberar()}
        else aviso(MSG[r.motivo]||MSG.erro)
      }).catch(function(){aviso('Sem conexão com a internet. Conecte e tente de novo.')})
      .then(function(){btn.disabled=false;btn.textContent='Entrar'});
    });
    inp.focus();
  }
  if(document.body)montar();else document.addEventListener('DOMContentLoaded',montar);
}
window.addEventListener('online',function(){var s=ler();if(s.codigo)reconferir(s.codigo)});
})();
