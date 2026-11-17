// These components load third-party applications in an iframe, not local native apps.
export const externalIframeComponents=Object.freeze([
 'imgCompress','timestamp','chinaedu','qwertyLearner','encryptionTools','colorAvatar',
 'relationship','webGradients','ip','uppercase','xiayigejiaqi','multiavatar',
]);
export function hasExternalIframe(original){
 if(externalIframeComponents.includes(original?.component))return true;
 const src=original?.iframeSrc;
 return typeof src==='string'&&src!==''&&!/^\/(?!\/)[^\\\x00-\x20\x7f]*$/.test(src);
}
// Only same-origin absolute paths without browser-normalized control characters are safe.
export const localIframeSql="(COALESCE(original->>'iframeSrc','')='' OR (left(original->>'iframeSrc',1)='/' AND left(original->>'iframeSrc',2)<>'//' AND position(chr(92) in original->>'iframeSrc')=0 AND (original->>'iframeSrc') !~ ('[' || chr(1) || '-' || chr(32) || chr(127) || ']')))";
