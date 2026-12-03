export function googleSignInOptions(href){
 return{provider:'google',options:{redirectTo:new URL('./',href).href,scopes:'openid email profile',queryParams:{prompt:'select_account'}}};
}
export async function signInWithGoogle(auth,href){
 const{error}=await auth.signInWithOAuth(googleSignInOptions(href));if(error)throw error;
}
export function oauthErrorMessage(href){
 const u=new URL(href),p=new URLSearchParams(u.hash.slice(1));
 const error=u.searchParams.get('error')||p.get('error');
 if(!error)return'';
 return error==='access_denied'?'Connexion annulée ou compte non autorisé. Choisissez votre compte Google personnel.':'La connexion Google n’a pas abouti. Réessayez.';
}
