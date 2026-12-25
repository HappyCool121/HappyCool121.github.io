/**
 * Full-width cherry-blossom bonsai letter-silhouette ASCII canopy ("IMARI")
 * and drifting cherry-blossom petal particle renderer.
 *
 * Renders 100% uppercase continuous "IMARI" letterforms onto 2x DPR 2D canvases
 * in Courier New with quantized cherry-blossom & bark RGB tones (plus a
 * royal-blue #0038A8 miniature palette for the AdRouter flagship showcase).
 */

export const CANOPY_DATA = Object.freeze({"cols":300,"rows":101,"blossomPalette":["#562134","#7f3247","#9f4058","#c24d73","#fb24bd","#9b6875","#fe46cd","#dd5eac","#f75fc0","#b88b9a","#fe6bd5","#e87fc1","#ff80e6","#fd85d3","#f698d1","#cfb2bb","#fe96e2","#eab0d6","#fca7de","#feafed","#fdb8ca","#fabae2","#e7c9d9","#fcc5eb"],"royalPalette":["#043294","#0539a0","#073faa","#0a45b5","#0c47b6","#0f4ab7","#285dc2","#295ec2","#3668c8","#3a6bc9","#4473ce","#4876cf","#5782d6","#5782d6","#628bdb","#638cdb","#668edc","#7095e0","#7197e1","#7a9de5","#7c9fe5","#7fa1e7","#82a4e8","#89a9eb"],"data":["4:fw,3:paaccp,f:qqqqsw,7:faaaabbccccp,6:wf,j:rssrussohniiinnnnqqmmmqqnmnnnndaaabbbbbbcdcccbccbchlhiiiiggegegeeiihhhhdddkkkkikmkttqiimqstvvvxx,6:veeh","5:fw,1:aabccp,r:paaaaabcfw,c:jw,h:rssusoonkiggggnnlosvqmmmnnldbbbbbcddddddddffw,4:vvtsqqqqnnmkkgeehdjlvxxxxokkkiqt,2:ngekmlovvtxxvvffjjfrw","7:aabcdp,r:aaaabbbp,h:pphgkkiw,a:rrroookgggkeemtvv,1:xxxrxbbbbbbdddddhinqtv,7:xttssqqqnnmnmnoqtvsolotxxx,1:qkt,1:w,3:gggknqqstttsu,4:wjffw","6:aabcdp,d:wqmqo,8:faaabaaonos,k:sqmq,6:wrprwrrlliggiqgegmsvvxxx,3:bccddddlonnkqqstvw,9:wttsqnkkqsvsqonnnooqrvx,1:xo,1:v,4:kkkmqsvxvtvvw,8:jdf,4:okq","4:paacddp,9:rqorxnmmmmmo,4:faaaaaaahkmmmx,11:lkmtsvtqltvxxxw,1:wccbcchooqqqqqxvxvx,c:roqmqxx,5:xqnqosttvtx,3:vw,1:xvtsqqvvx,6:ner,6:indcdeekttx,1y:x","3:paacddj,9:lnmmnnkmnnnmmw,1:faaaaaaaaabo,14:imotttxxxxstvw,1:xcchlonqqq,2:xrx,1:xxx,b:rqqqqqqnsx,6:xikqttvtv,5:sqt,1:w,1:vxv,8:lgeg,6:o,1:jdj,1u:j,5:xktt","0:r,1:faaccdf,9:snkkkikkknkkkkbaaaaaaaaaabbbaajw,v:wlhihqmqvwxx,2:wbbcdhggkmqqssqqr,i:rssstssqqkggkovxvoqmmkko,7:sx,f:vt,1:xv,8:pd,1x:j,2:eeeh","0:kcaabddc,9:vmqiikikkgkkicaaaaaaaabbbbbbbabbbaaabjw,6:pfaaaaaaaaaabbbffhggggicnmqtxwj,1:pchnigkkkmqqsssssq,g:w,2:xvvuuuuoniggiinsossssqnn,6:ox,i:w,a:jd,9:r,1i:wqinuf,1:wn","0:baaccdcw,a:sqmmmmmikicaaaabccbbbbccccccccccbbbbbaaaaaaaaaaabbbccbbbbbbbbbbddccbcdddhddhnkmkmknnnnqqqssvvr,f:j,4:xx,1:vvssoqlnuussvuuuustnw,5:ro,u:jdp,2:p,1:ww,1r:dj","0:abbbcdp,e:okkklaaaabaccddddccbbbfjfffdddddddccccccccccccdccbbbbbbcccccddcccccddgkkknmmnnmooqqqtssv,g:rr,7:x,1:xvxv,1:xuuuuxvxxxxxts,7:vj,q:w,3:fw,1:wp,1i:w,c:jp","0:abcddf,g:rdaaaababbbcdddccb,c:wpfcdddddddddddbfw,6:rliii,7:vqmkkmmmmmmmssssqqssssno,q:v,3:u,1:u,4:xxxxw,9:j,p:kel,3:jw,3:p,1:wlrw,1e:jp,a:f","0:bcddc,a:w,1:wkklaaaabbbbbccddddfw,p:jdccbf,5:liikkkkllllw,2:xxvqmmnqtnnnstttsrstsnmmnsssqqsw,h:xxx,2:x,1a:v,6:wfp,4:nkmmw,1c:mknjffjr,5:dd,g:w","0:ccdd,9:kkkiikkaaaaababcccdddh,3:rsoor,3:wwr,g:pjddbcw,2:hikiiiikkkkl,2:vxvxttsx,4:ptvvvtqnmmmmqqqqsqqs,i:xxxxxx,h:red,y:w,1:p,3:rqvw,1n:ufjcdd,2:tmr,5:wwwxxv,9:xx","0:cdd,9:lgghcaaaaaabbccccddhllkqoqqqqqnr,1:oqossr,3:rsrx,1:rrr,3:w,3:pcccjliiiiiiiiikko,2:ww,3:ww,6:jonmmkmmmqqmmnoqqr,14:eeeel,y:p,1:oehw,1n:mgee,2:vlhcdkeq,5:xrsmklxvt,6:vt","0:ddw,9:xdaaaaaaabbccccdhiilqqnllqqoqqnosooooqs,2:rnkknnnnoooqqs,5:jcdiigggggiiikkr,g:dhmkkkgegkkkmnv,14:nkkgeew,z:jr,1:v,1n:mmkq,7:cf,2:x,1:xxtqmktqmmm,6:rq","0:dp,2:vkikkl,1:faaaabbbcccbcchhiiitttsssqnnqlnnlnqnnoosvwtnkmikklnnqnqov,4:liiiggggiiiikkkn,h:okgggggegnnooqqs,12:tqtqmn,10:snnr,1m:wtkq,9:jcdovxxttqkmmmm,8:q","0:hnoskgiihaaaaaabbbccbbblossnhoxvvssooqnnmkkkkkknqsvvxxxqqqkikkknnnns,3:okiigghtxxxx,1:snl,h:rssnkmmggkknoutttx,11:xx,1:xx,17:w,1x:rqqqqmmkkkkdc","0:kkkkgicaaaabbbcbcbbbbhov,5:vvsssoqsqkgggigggkkqtovxxxsqmnkgkgkikkm,3:lkkgiqxxxxx,1:xsnttv,e:stvvossqnqikluuvtx,4d:tqmmnddddddddf,4:x,1:xx","0:gkkhbaaaaaacbbbbloollls,1:wvsrrstqsssssnmkggeggkmoqttvrxxsqmmmmimmkkl,3:rggggisxxxtmkiqttvttossr,8:wttxtttvvttqkqlsttv,4e:tqmmmmmkknojbcdj,1:xxxv","0:kibaaabbcdddfbfosstsqqsvusssssoqqtoooqqmkmqggttsssvxxxldhiqtx,3:xodl,2:liiktotttiggmmqttvxxxxlkqp,7:vvvvxxrxxxxtqsqq,4:rvhlx,47:xvtqmmmmmxw,2:wvhcddvt","0:aaaabbbcdddcbbrsstttssstsosssqmmnqsvtqmmqttttttttlllnlkihintxx,1:xroqqsttsstttttmkmqqqssvxxtt,g:xxxxxxxsttssoffd,2:i,4e:x,8:skklxxv","0:abbbbbccbdhhhlxvrsssuoqqnoooqnkqtossqqmmtttttttttnlddiktttttqmkmqsstttv,1:vxvxxttttstxxv,2:wx,i:xxx,1:xvttsvvrvvv,1:jfw,3b:lm,1b:rtttt","0:aabccbbbhiiihx,1:xxttsosnqnnolikqtovvsstqqtxvxxxxxxccccchxtx,1:xmgknouuvtxw,1:xxx,2:xxxxxx,7:fp,j:vtx,6:xttx,2:h,1:p,3a:rd,18:w,1:stssq","0:cbbbbhhhiiiho,2:vroosoonknhiiggkoosussstqqoxxpuvolovvvxvxx,3:xnqqvxx,5:xx,6:w,a:fcp,d:wx,2:xxsooqqssxx,3:igi,2:pw,1:pp,36:j,4:r,10:uuurqmnmk","0:bbbclhiigiiihtrssqsooooniiiieegsuvuxxxxsoccdhikmstxxvxv,4:x,1:xrxx,p:r,1:wf,4:roo,c:uuuvvsxxx,3:xt,2h:r,x:pp,2:h,k:xxxx,c:xsqnmkggi","0:bbbchhihhhhhihqsqqqqqmkkgeeeeegmqtxx,1:xxvdhiimmmqvx,4:r,8:xxx,s:f,n:x,2q:p,6:x,5:vx,2:u,b:xt,4:f,1:x,m:xxx,2:v,3:rx,3:xqmgghdds","0:cddddhhq,3:xhhhhhhhhnqqssttqmmqttvvvjbbiggkkmqotrx,e:xxxx,n:j,3:j,12:w,2c:j,2:sgm,2:xxvstsouv,e:ppucl,f:x,6:vssox,3:xxxvvtsssdcjcnq","0:nnlnqqqsttrtttttqhhttvvxxvvtvtnqqtttvchkmnmnntvuu,1b:pw,3f:f,1:gs,1:xvtx,1:sv,1:xtsx,1:x,d:vcj,6:x,1:x,1:x,2:xxx,1:xxvuvqmit,2:xxlccccfxvxvxxxq","0:qqqqtvxvtttmmmqqtlxwxxxxxxvtvtnlqtvxxosqsssssx,1f:wf,3g:jfp,1:vvsvvstsvxxxx,f:w,1:x,1:wxvtssttxxvxxxtttrsnkkmttttmiddittxtttvtq","0:qqqxxxxxvxvtmmmqql,9:txvllklqx,1:fsttttts,1i:nr,3f:ivudcjsstqx,1:xxxx,e:xtvxvsoqqmmkttvtqtsxsqqqx,1:xxtkhiklqolqtttttttm","0:ttx,2:xxxxxxtqmmmmlcfhhx,2:vhiikikkllvlhtvvxtnklt,4v:rsh,4:rsqqstwxxxxxxttx,5:wqiqxxxvstqmkgkttstkigi,2:flsx,3:tknlovxvrssttggqgg","0:xxxx,5:kemmmmqqonnqqlhgeghiillll,1:lmtttljccdqox,6:vmmmqtx,4n:xttvonktnvxxsxvtr,7:rrvqtvttqmtqsx,1:tigggo,2:lmkkgggmmqqxvvvttlmgegeeg","0:vrsqqnqmkgeegemtnnqqqqsnhhittqqt,2:roqtttvxxudccp,4:mmmmmmmqttt,2g:j,13:x,2:w,w:wxxtuuokimqqoluvs,e:qit,1:xxxxoigikk,2:xnniiiigkqmqvxxxtslkkkgkkk","0:rvvttssosqnkggemqqssqqsttttx,4:x,5:svxxxx,2:rfdccddhhhhimmmqqt,2i:j,1:sr,w:xtxxxx,w:oqquonkgggggnqo,e:rnksqltkiggiikl,3:sqonnnkkinkqvxvtsnnnninhn","0:xxwvssuuuuoqmkmmqqqtqqqmlo,7:ot,2:tqxxx,7:pcdikihdddhmmqq,2j:snht,u:jegkmkx,x:rqoonmgeekkkgdw,d:okkikgggggiidf,4:rsqqnllnkkkkl,1:xoooooqnqqq","1:xuvuvu,1:uuuuststqigggkkks,3:sgggkmnqqqt,c:dhkkkkmmqttqqs,2i:lge,1:f,u:deeek,y:rqqqommskmnkmmmfw,4:ww,3:ww,1:skkkiiiiiiihcccj,2:ssx,1:onnsqnnv,1:xsssoowqnqq","0:xxwx,5:uuuvrxxxqggkkkkkolgggmmknoqqqqsv,8:rqmmmmqttttxtsdcc,b:vkqx,1z:wvqq,2:jj,1:w,t:ed,g:xxxxx,f:sqqsqqqnmmmntttvvp,3:xsttxxxx,1:lkkkkkkiikl,2:bcdddj,d:rrvx,2:ooo","a:ustxx,2:xqkmkmmkkmqsoqsuxvsssqqs,7:smmmqtmmmttxxw,1:x,1:lcj,8:xkkmq,20:nmeex,2:wfj,4:xl,m:j,h:w,1:wxx,g:rqqqsqmmnttsrstssnmnnmmmsvvw,1:rllokkkkiil,4:fbbddfw,1:wp","a:vttxxx,1:tggkknsvvuu,1:w,1:xxvxxxxxtr,7:stttlmkmqtr,6:hilfj,6:hggk,27:f,3:c,3:ee,m:f,8:xxxx,4:uv,2:u,1:w,l:snosstqqqoonnmmmmkmmt,2:jfccdihiorpjjfbbcddddddddddddccjw,6:fb","9:vssvxxxxtmqqotxx,2:u,4:xvxx,1:xxxv,b:vssvvx,7:kkq,2:ddh,2:p,1:xsv,28:jdpof,1:w,o:jl,5:lsvvxvuvxuuosxttvxx,6:rw,d:vssssqqonnnkmmmkhdcccccdddddcccccbbcccbbbccccccccccccbcbbbbbcc","7:xxxxxtxxtstxxxxvx,2:p,19:dcjjjjjffjp,3:xomo,1t:wh,6:pcd,q:s,5:lntsssuoqknniinouuvxxw,2:j,d:otsstqnqmmkkkmncbbvvomqcdiiibaaaaaabaaaaaaaaaffbaaaaaabbbbbbbbbb","b:rsttxw,1k:pf,9:wppsx,24:cd,7:v,2:r,e:tr,5:lkmqqqqonigggnosvvvtsrj,e:oqsssqqkgggiccb,2:xxrvmqggggi,p:wfaaabaaaaa","a:wx,9:p,1h:pw,c:w,23:pdfxo,4:vggks,6:xxx,1:w,1:tqx,3:wvvttnki,6:vnnqqqqqr,9:xx,2:xr,2:sqqoondcx,1:wvtt,1:xxvvsmkw,x:xlaaaaa","25:j,2b:vvtgedccnh,5:hev,5:wrxtsxs,2:r,2:xxttttoonqx,4:xtmnqov,a:vxvxoqqqqohccbbp,1:xxxxtontvtqmho,w:mmmmgaaaa","l:w,1j:wfp,2a:xki,4:cdf,7:sttvxsoiggi,4:xoxwxvsonnmqotsqnkkqsttvv,7:vttqqmmoldddccbf,2:xxxvvsgeemeggkllnooow,5:nmmqs,g:vsolaaaaa","25:ww,1:jw,1:rlqw,2d:ccdj,2:rstttsqmkgeg,3:xskmxxxxvovxxnqqnnnqooqqottx,5:wssoidddddbbbbbloqx,2:vvqeegigiosvrrw,9:oeeeecf,e:bbbbaaa","m:p,1g:reei,3:w,2f:qehp,2:pcrxxxxxtqmgeg,1:nqikkkihhdccddheeeegminnnndcffffbcddccccbcbaabhnnmmmmmqnnqnkiiiinoouussr,f:jj,8:jcccbbaaaj","m:p,1g:qmg,6:p,2c:vtkg,6:qnqqqmmkx,1:xqkkkkkkmhiiiiiiiegggeegikikkihbbbbbbbbbabaaadnmmnmqqoqqqqqqoqlnnooosrrvqr,h:bduujcccbbaaaaaa","23:t,b:p,29:vttt,7:sos,3:vxxvvqkkkmgdhkiiiihhhhihhiikikkkkl,3:jbbbbbbaajmmnmmmqqqqqntsssssqqssrvtoqor,g:wfccdcbbabj,4:aw","4a:j,f:vx,d:xmmhstigggeihlhiiiihiiiiiiihllllv,3:jbccbaaaa,3:rqqqqqos,2:xqtssssssssuuvw,h:bcdcccbbj","46:wpjjjjj,k:xtvtr,1:xmmmqiiiiiiiihh,2:plrw,1:liiiiil,7:jbccccaaf,7:vqooqonnkmssrohorrrvvrjcccccccccccfffccdcbbbp","4d:jw,j:xxsttqmqqmmiiiihnlnnhj,1:rtrrlhhhihhbbbbbbcbcccaaa,a:rooonnmgkvtxccf,1:w,1:ww,a:wpfcbbbbap","39:p,2:w,8:x,t:f,h:wxvssqkgkmqmkiiiknhhiinnnnooqqdcbbbbcccbbbccaaaaw,6:rh,4:vsqkeegqtrtdp,j:bbb","3b:jvi,7:eet,s:f,7:wtxxxw,4:vssqnkgggmqs,3:hiiiihnnnnqqqqhcdhbbababbaaaf,c:jffoqqngggggmmtlb,i:bb,q:xqt","3d:jp,7:h,q:xvxv,5:vsstxxvx,1:vxvvsqqnnnkgms,4:whhhhiinnnnnqqnqqqo,3:pfaaa,d:wj,2:nqnqnqkkkkmqcb,2:r,4:ww,7:jb,t:vn","3e:llf,6:pj,c:xxxtx,6:xxxxxr,1:xxxoqqsvuuvovvvvr,2:oqnmnmn,5:wxollmegeggkinnoor,i:p,6:wossssssotoocflkknqssstr,5:bf,s:jjjp","3f:vilfjw,2:vpccd,9:vttqe,7:xuuvtssvvqqqkmqottoustw,2:xstqqo,6:voqonkggggggnnqssr,r:wvvvvvtssobcikkmqqqqsrr,3:jb","3m:xtqheedcj,8:xvhh,4:vossuunkkknqv,1:tqegnnqqstwx,a:pbvsssoniigikkknnno,12:vdkkkkgggkqsv,4:jj","3m:xqqmgkt,2:wcfj,8:wp,2:snnmmmiiggko,2:vtsmgkqostsvtv,5:pcbccjrsssnkkkinnnnkn,13:plnqnqnnnqtvxv,3:jw","3n:uvxttt,5:ccccddp,3:f,2:wonmkkxxtsqsxrvsqqkkmnoxxrssufcccccbaf,5:nkkklxnnnl,y:rqmqr,1:fooo,1:rqqqvtvxv,3:p","3y:xhiodddcbbbccffdddxxxvsqoxvimmnkkxxxx,1:xonnnlbabjaf,7:rlx,15:eeespbc,4:rssx,7:w","3z:ld,b:vvvttssssqntvigggio,1:xtkknnossv,2:dx,1:b,1j:wcees,2:hd","3x:f,4:hdhxrpjfp,1:wxvvstkgeeeqqkkknoqieggkmnqss,1:f,4:b,1j:c,1:tqx,2:heeh,7:p","3v:f,b:fi,3:ronnqkkgggenoqnikigggggnns,2:p,6:f,1d:tmgoff,7:eegmn,6:j","3o:rhsjff,c:j,5:oqoqqqniiigklnligkkkkkinosv,8:j,1d:sihvrj,7:qqtvt,6:w","3s:p,c:p,6:ooooqnnnnnnkiikkkklknlqsssv,7:dei,1f:wd,9:rvw","44:p,7:oooonqnoonnl,2:nkknlnr,1:rrsx,7:vqqkt,1e:lqx","4h:lnoonil,4:llop,e:vtv,1f:w","4h:hiiiiih,23:p","","","","","","","","5c:wlllp","2v:w,2e:riiiliklw","l:xr,3v:ttt,g:rlllr,4:oinooonl","k:pj,27:qp,1m:kkqm,a:vvvw,1:wnlnkki,3:lnnonqnqqqooow","k:j,1w:x,b:er,1n:eeh,8:xtsoqqnlnlnkkkiioknnnnnnnqoooov,7:w","c:xsr,3:rwj,e:w,1e:xttql,9:pj,3:x,1l:j,9:vsoonnkiniigikkkkkkiiiinqnqnqqr,6:p","b:rqqqqqqqqn,d:p,17:w,7:qmmemh,8:f,1:degmt,1j:wp,a:oonkkggggikkinqokeggggmkqqqqqr,5:p,d:p","b:onnnnkknnkxp,1j:j,7:wlmeeh,7:f,1r:w,8:rsnnkggeggmqlniiqqqgeeeeknosvvx,4:do,3:wj,7:j","9:onkkiiggkkiksv,8:wvp,18:w,9:leew,3:mmsjp,1r:j,2:jp,2:wsqonnkgegxxsqnkigisnkkmkqqssttvv,1:pw,d:p","9:sqkkgeggimqqqqq,7:hj,19:w,b:s,4:ledc,1:wrl,1o:b,1:ww,3:rqqnlqnntxxxsiigggktxqqqstttttvvoj,c:fiv","9:vsqkkggiqqqqnnkklr,4:f,1a:p,9:tsqr,5:cj,1:teego,1a:wll,9:fabbabclnnlo,4:xxtkknnmqltxssqtv,1:xxhllu,1:wpfccbbcddj","a:wvttssmikknkkkkkklllj,1b:j,4:wxvvvsqqq,2:vrod,3:qqqr,13:rnnnl,1:lnkkkl,6:babcccccfp,1:ssrvxtnnnkgqqqstvvvsqttxtkkmmnr,3:f,5:pjccccp","c:wtttkkkiiiiiiiiknkkl,1a:j,4:vxvtqnnnnolqnnd,19:nknnnnnkkkkklssssvaccbcw,6:wvvtsssqqkgiqsvv,2:omgggiimnnnnnv,3:p,a:jfj","e:vtkknkiiggiigiikll,19:wf,4:vvstmggggknnnlc,18:wlnnnkkkiiiiiossssvcbp,b:wxtsqonnkggktv,2:qmikgiksuusnlw,4:p,c:wjj","h:stttkegggiilll,1a:jj,6:tmkikggiiihcdvvvr,1:xxvwx,x:rsqnnkkggggggnnossvx,7:rrw,6:rssoosqnkmklooqqssnnnuuuux,7:hegmt","i:osstmkmqnno,f:p,w:cj,5:rsssqqqnkklochotstttttttv,v:roqoniikggggegnqoqov,6:wnmmmqqo,3:vssussssousnnqovruvuvvuxxx,8:htttxw","8:ih,8:cdlmnr,1:onnnnr,5:pjhr,4:wppw,s:bw,7:tss,2:woll,2:clqnqqqqoosqqqo,k:w,7:wrqqoqnnmmkkmkiiqsst,7:vmkkkmqq,3:vvvvvsvvvvssqsov,2:w,1:vxxxx,b:xxx","8:p,8:wbf,7:sqo,2:qnqhdegmsw,w:ff,j:fbdqmkkgggknnqqnw,1:w,g:jaaaaabjp,1:roonnoqonnnnnnkhhiihh,5:rnkkmknnqqq,3:w,2:wxvxvvvx,7:vvxw","h:fb,7:oosqnnkqs,2:joqsr,u:jbp,k:wbstnkggggginnorwpp,e:paaabbbbbbbbbcbbboqqqoonnmnhiiihhl,3:vqqmggkknqssvw,5:wxxxv,9:p","9:w,7:bc,5:poqmmggmqqqvw,x:pbb,n:clsttsgeegnqsv,5:p,9:aaaabccbbbccccbbbbccoqoooonnoniihhlnhiiikqqmmgkmqssvvv,k:pw","0:qqmr,6:p,3:h,1:wbdw,2:fdnttqgggkknnoqs,u:jbbbfpw,l:cccvvvqeknnlqoss,c:faaacccbcbbbbbbcdhhhhhhxwrvrx,1:hlnnlnkhiiiimmqqmmqtttvtx,m:j","0:mmml,7:phh,2:fbbcbbcjqsxxgggkknqqqs,q:jbbbccccffcccccbbccbbbbcpvvrrrrrhcfvtqkkqnoqqoooo,9:paabccccbj,8:liiihhh,9:hiiihiiiiiikqmmq,2:vvttv,o:j","0:kkdd,8:cw,1:jbcccl,2:sqqttkmmmqqosv,n:jbbcccdcj,i:wrrvvrsssssrrstqs,1:rooqooqqsx,5:jaaaacccbp,5:ror,1:lliiiiihlhhiiihlxhigggggiqqhikq","0:mger,8:fjbbddekkktssqsommqqqqv,k:pfbbcccccfp,i:rrrvvvuussslssssstqo,4:tqmqqqqq,2:baabbbcbbj,4:olkkkkkiiihhhiiiihhiihlxheeggghqtvtttv,f:stx","0:rhj,9:baccjdkkkk,2:rssssqqqqqqv,9:bajwpjbbbbcccccdc,k:rosososvrosoqnssssssnqqqqqmmmnnnqhaaabbabbbbbffcflkkkiiiikgighhiiiiiiiiihihkkkkkkttvxxx,2:wonmmo,7:vqttv"]});

const LETTER_CYCLE = 'IMARI';
const ALPHA_BASE = 97;

let cachedCells = null;
export function getDecodedCanopyCells() {
  if (cachedCells) return cachedCells;
  const cells = [];
  let letterIdx = 0;
  const rows = CANOPY_DATA.data;
  for (let r = 0; r < rows.length; r += 1) {
    const rowStr = rows[r];
    if (!rowStr) continue;
    let col = 0;
    const chunks = rowStr.split(',');
    for (let c = 0; c < chunks.length; c += 1) {
      const sep = chunks[c].indexOf(':');
      const gap = parseInt(chunks[c].slice(0, sep), 36);
      const run = chunks[c].slice(sep + 1);
      col += gap;
      for (let j = 0; j < run.length; j += 1) {
        const colorIdx = run.charCodeAt(j) - ALPHA_BASE;
        const ch = LETTER_CYCLE[letterIdx % LETTER_CYCLE.length];
        letterIdx += 1;
        cells.push({ r, c: col, k: colorIdx, ch });
        col += 1;
      }
    }
  }
  cachedCells = cells;
  return cells;
}

export function renderCanopyCanvas(canvas, opts = {}) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const rect = canvas.getBoundingClientRect();
  const cssW = Math.max(2, Math.round(rect.width));
  const cssH = Math.max(2, Math.round(rect.height));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const palette = opts.palette === 'royal' ? CANOPY_DATA.royalPalette : CANOPY_DATA.blossomPalette;
  const alpha = typeof opts.opacity === 'number' ? opts.opacity : 0.88;
  const [cMin, cMax] = opts.cropCols || [0, CANOPY_DATA.cols];
  const [rMin, rMax] = opts.cropRows || [0, CANOPY_DATA.rows];
  const spanCols = Math.max(1, cMax - cMin);
  const spanRows = Math.max(1, rMax - rMin);

  const cellAspect = 0.60;
  const scaleByW = cssW / (spanCols * cellAspect);
  const scaleByH = cssH / spanRows;
  const rowPx = opts.fit === 'contain' ? Math.min(scaleByW, scaleByH) : Math.max(scaleByW, scaleByH * 0.96);
  const colPx = rowPx * cellAspect;

  const drawW = spanCols * colPx;
  const drawH = spanRows * rowPx;
  const offsetX = opts.alignX === 'left' ? 0 : (cssW - drawW) * 0.5;
  const offsetY = opts.align === 'center' ? (cssH - drawH) * 0.5 : 0;

  ctx.globalAlpha = alpha;
  ctx.font = `700 ${Math.max(5.5, rowPx * 1.04).toFixed(2)}px "Courier New", Courier, monospace`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const cells = getDecodedCanopyCells();
  const buckets = Array.from({ length: palette.length }, () => []);
  for (let i = 0; i < cells.length; i += 1) {
    const cell = cells[i];
    if (cell.c < cMin || cell.c >= cMax || cell.r < rMin || cell.r >= rMax) continue;
    const x = offsetX + (cell.c - cMin) * colPx;
    const y = offsetY + (cell.r - rMin) * rowPx;
    if (x < -colPx || x > cssW + colPx || y < -rowPx || y > cssH + rowPx) continue;
    buckets[cell.k].push(cell.ch, x, y);
  }

  for (let k = 0; k < buckets.length; k += 1) {
    const list = buckets[k];
    if (!list.length) continue;
    ctx.fillStyle = palette[k];
    for (let j = 0; j < list.length; j += 3) {
      ctx.fillText(list[j], list[j + 1], list[j + 2]);
    }
  }
  ctx.globalAlpha = 1;
}

export function initBotanicalAscii(heroCanopyCanvas, adrouterCanopyCanvas, petalCanvas) {
  const drawCanopies = () => {
    if (heroCanopyCanvas) {
      const mobile = window.innerWidth <= 900;
      renderCanopyCanvas(heroCanopyCanvas, {
        palette: 'blossom',
        opacity: mobile ? 0.62 : 0.84,
        align: 'top',
        fit: 'cover',
        cropCols: mobile ? [0, 175] : [0, 300],
        cropRows: [0, 101],
      });
    }
    if (adrouterCanopyCanvas) {
      renderCanopyCanvas(adrouterCanopyCanvas, {
        palette: 'royal',
        opacity: 0.92,
        align: 'top',
        fit: 'cover',
        cropCols: [0, 300],
        cropRows: [0, 58],
      });
    }
  };

  drawCanopies();

  const ro = new ResizeObserver(() => drawCanopies());
  if (heroCanopyCanvas?.parentElement) ro.observe(heroCanopyCanvas.parentElement);
  if (adrouterCanopyCanvas?.parentElement) ro.observe(adrouterCanopyCanvas.parentElement);

  let paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let rafId = 0;
  let lastFrame = 0;
  let particles = [];
  let ctx = null;
  let pWidth = 0;
  let pHeight = 0;

  const PETAL_PINKS = ['#e879a9', '#ee91b7', '#f2a3c3', '#d96698', '#ff8ac8'];
  const PETAL_BARK = ['#8b6247', '#a37555'];
  const PETAL_LETTERS = ['I', 'M', 'A', 'R', 'I'];

  function seeded(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function resizePetals() {
    if (!petalCanvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const rect = petalCanvas.parentElement?.getBoundingClientRect();
    pWidth = Math.max(2, Math.round(rect ? rect.width : window.innerWidth));
    pHeight = Math.max(2, Math.round(rect ? rect.height : window.innerHeight));
    petalCanvas.width = Math.max(1, Math.round(pWidth * dpr));
    petalCanvas.height = Math.max(1, Math.round(pHeight * dpr));
    ctx = petalCanvas.getContext('2d', { alpha: true });
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.max(14, Math.min(28, Math.floor((pWidth * pHeight) / 34000)));
    const rng = seeded(2026121);
    particles = Array.from({ length: count }, (_, idx) => {
      const isBark = rng() < 0.14;
      const pal = isBark ? PETAL_BARK : PETAL_PINKS;
      return {
        x: rng() * pWidth,
        y: rng() * pHeight,
        vx: -10 + rng() * 24,
        vy: 14 + rng() * 20,
        swayAmp: 12 + rng() * 22,
        swayFreq: 0.45 + rng() * 0.75,
        phase: rng() * Math.PI * 2,
        angle: rng() * Math.PI * 2,
        spin: (rng() - 0.5) * 1.1,
        size: 13 + Math.floor(rng() * 3) * 4,
        alpha: 0.34 + rng() * 0.28,
        ch: PETAL_LETTERS[idx % PETAL_LETTERS.length],
        color: pal[Math.floor(rng() * pal.length)],
      };
    });
  }

  function drawPetalsFrame(dtSec) {
    if (!ctx || !petalCanvas) return;
    ctx.clearRect(0, 0, pWidth, pHeight);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let i = 0; i < particles.length; i += 1) {
      const p = particles[i];
      if (dtSec > 0) {
        p.phase += dtSec * p.swayFreq;
        p.x += (p.vx + Math.sin(p.phase) * p.swayAmp) * dtSec;
        p.y += p.vy * dtSec;
        p.angle += p.spin * dtSec;
        if (p.y > pHeight + 30) {
          p.y = -24;
          p.x = ((p.x % pWidth) + pWidth) % pWidth;
        }
        if (p.x < -30) p.x = pWidth + 24;
        if (p.x > pWidth + 30) p.x = -24;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.globalAlpha = paused ? p.alpha * 0.45 : p.alpha;
      ctx.fillStyle = p.color;
      ctx.font = `700 ${p.size}px "Courier New", Courier, monospace`;
      ctx.fillText(p.ch, 0, 0);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function step(now) {
    rafId = 0;
    if (paused || document.hidden) return;
    if (now - lastFrame >= 33) {
      const dt = Math.min(0.08, Math.max(0.01, (now - lastFrame) / 1000));
      lastFrame = now;
      drawPetalsFrame(dt);
    }
    rafId = window.requestAnimationFrame(step);
  }

  function syncPetals() {
    if (!petalCanvas) return;
    petalCanvas.classList.toggle('is-paused', paused);
    if (paused || document.hidden) {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      drawPetalsFrame(0);
    } else if (!rafId) {
      lastFrame = performance.now();
      rafId = window.requestAnimationFrame(step);
    }
  }

  if (petalCanvas) {
    resizePetals();
    drawPetalsFrame(0);
    syncPetals();
    window.addEventListener('resize', () => {
      resizePetals();
      drawPetalsFrame(0);
    });
    document.addEventListener('visibilitychange', syncPetals);
  }

  return {
    setPaused(nextPaused) {
      paused = Boolean(nextPaused);
      syncPetals();
    },
    redrawCanopies: drawCanopies,
  };
}
