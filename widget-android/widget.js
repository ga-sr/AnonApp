// Previsão do Climatempo. A cidade é um ajuste de cada cópia do widget.
const SITE = "https://www.climatempo.com.br/previsao-do-tempo/";
const M = Modifier, { Normal, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, HOUR = 3600000, NUM = { fontFeatureSettings: "tnum" };
const K = { ground: ColorProvider("#A5DDFE", "#012A3E"), ink: ColorProvider("#012333", "#E5F4FE"), soft: ColorProvider("#204E66", "#A5C0CF"), muted: ColorProvider("#24536C", "#8EADBD"), box: ColorProvider("#7DCFFE", "#003A54"), line: ColorProvider("#5E8DA7", "#587787"), accent: ColorProvider("#024E6E", "#85D2FE"), onAccent: ColorProvider("#FFFFFF", "#012A3E"), track: ColorProvider("#83B6D3", "#3A5D6E"), band: ColorProvider("#024E6E", "#024E6E"), onBand: ColorProvider("#FFFFFF", "#E5F4FE"), softOnBand: ColorProvider("#B8CDD6", "#A5C6D6"), markOnBand: ColorProvider("#A5DDFE", "#85D2FE"), cloud: ColorProvider("#FFFFFF", "#DCE5EE"), sun: ColorProvider("#FFC24D", "#FFC24D"), moon: ColorProvider("#FFF1C7", "#EDE3C2") };
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const oval = (x, y, w, h, color, more) => d => d.drawOval({ color, topLeft: Offset(x, y), size: Size(w, h), ...more });
const cloud = (x, y, w, color) => { const r = (left, top, wide, high = wide) => Rect(x + w * left, y + w * top, x + w * (left + wide), y + w * (top + high)); return d => d.drawPath({ color, path: Path().addRect(r(0.15, 0.2, 0.7, 0.3)).addOval(r(0, 0.2, 0.3)).addOval(r(0.7, 0.2, 0.3)).addOval(r(0.16, 0, 0.42)).addOval(r(0.48, 0.08, 0.32)) }); };   // ONE Path, so that a see-through color shows no seams
const line = (width = 2, dash, cap = StrokeCap.Round) => ({ style: Stroke({ width, cap, ...(dash ? { pathEffect: PathEffect.dashPathEffect(dash) } : {}) }) });   // the last argument of draw, oval and rect: a line in place of a fill
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, s, cloud, sun, wet = cloud, night = false) => kind === "clear" ? Icon(night ? "moonFilled" : "sunFilled", M.size(s), { tint: sun, contentDescription: kind }) : Canvas(M.size(s).semantics({ contentDescription: kind }), { viewport: [20, 20] }, d => {   // the weather. kind: clear, partly, cloud, fog, drizzle, rain, snow, storm. cloud, sun, wet: colors
  const fill = (k, color) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color }), rule = (k, color, w = 13) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color, ...line(s / w) });
  if (kind === "partly") { fill("low", cloud); fill(night ? "moon" : "sun", sun); if (!night) rule("rays", sun, 16); } else if (kind === "cloud") fill("mid", cloud); else { fill("high", cloud); if (kind === "storm") fill(kind, sun); else rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13); } });

// As cidades do Climatempo (de sitemap/previsoes-cidades.xml), uma linha por estado ou país: estado|país|fuso|cidades.
// "código:" abre uma série de códigos seguidos. Cada cidade tem 3 sinais, a marca do seu nome sem acento nem espaço.
const DIGITS = "!#%&'()*+,-./0123456789;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{}~", SEED = 471, PREFER = [7344, 8175, 7181, 7519, 9116, 7601, 8161, 7553, 9046, 7669, 7671, 7312, 7333, 9565, 8782, 8164, 7589, 8238, 9067, 9079, 9757, 9080];
const ZONES = "America/Rio_Branco America/Sao_Paulo America/Manaus America/Eirunepe America/Campo_Grande America/Cuiaba America/Porto_Velho America/Boa_Vista America/Noronha Asia/Dubai America/Nassau America/Cayman Asia/Seoul Europe/Monaco Asia/Singapore Asia/Kolkata America/Monterrey America/Mexico_City America/Jamaica Atlantic/Bermuda Europe/Sofia Europe/Helsinki Asia/Jakarta Europe/Malta Europe/Oslo Europe/Bucharest Africa/Dakar Asia/Colombo Asia/Bangkok America/Lower_Princes Asia/Kuala_Lumpur Asia/Taipei America/Montevideo Africa/Casablanca Asia/Kuwait Asia/Riyadh America/Guayaquil Europe/Brussels America/Caracas Africa/Johannesburg America/Bogota Pacific/Honolulu America/Aruba Pacific/Auckland America/Lima Europe/Athens Europe/Dublin Europe/Copenhagen Europe/Luxembourg Europe/Budapest Europe/Stockholm Europe/Belgrade Europe/Kiev Asia/Damascus Europe/Moscow Africa/Cairo Asia/Tokyo Europe/Vienna America/La_Paz America/Cancun Asia/Jerusalem Australia/Adelaide Australia/Brisbane Australia/Melbourne Australia/Sydney Europe/Berlin Europe/Amsterdam Europe/Zurich Europe/London Europe/Istanbul America/New_York America/Denver America/Chicago America/Detroit America/Anchorage America/Indiana/Indianapolis America/Los_Angeles Europe/Paris Asia/Hong_Kong Asia/Shanghai Europe/Madrid Atlantic/Canary Europe/Rome Europe/Lisbon America/Toronto America/Vancouver America/Argentina/Salta America/Argentina/Buenos_Aires America/Asuncion America/Chihuahua America/Mazatlan America/Tijuana America/Hermosillo America/Merida America/Santiago America/Punta_Arenas America/Argentina/Cordoba America/Puerto_Rico America/Managua America/Matamoros America/Ojinaga Asia/Baghdad America/Tegucigalpa America/Guatemala America/Boise America/Phoenix America/El_Salvador America/Santo_Domingo America/Havana America/Costa_Rica America/Panama Asia/Bahrain Australia/Hobart Australia/Darwin Australia/Perth Asia/Qatar America/Regina America/Edmonton America/Thunder_Bay America/Moncton America/Winnipeg America/Halifax America/Whitehorse America/Iqaluit America/St_Johns America/Yellowknife America/Cambridge_Bay America/Dawson_Creek America/Fort_Nelson America/Pangnirtung America/Rankin_Inlet America/Glace_Bay Asia/Urumqi Africa/Ceuta Asia/Jayapura Asia/Makassar Asia/Kuching Atlantic/Azores Atlantic/Madeira Asia/Barnaul Asia/Yakutsk Asia/Vladivostok Asia/Anadyr Asia/Magadan Asia/Sakhalin Asia/Chita Asia/Irkutsk Asia/Novosibirsk Europe/Volgograd Europe/Samara Africa/Abidjan".split(" ");
const ALIAS = { novayork: "newyork", novaiorque: "newyork", lasvegas: "lasvegasnv", washington: "washingtondc", filadelfia: "filadelfiapa", saofrancisco: "sanfrancisco", toquio: "tokio", pequim: "pequin", cusco: "cuzco", varsovia: "warsaw", praga: "praha", cracovia: "krakow", florenca: "firenze", mykonos: "mikonos", marrakesh: "marrakech", marraquexe: "marrakech", assuncao: "asuncion", cidadedomexico: "ciudaddemexico", beirute: "beirut", calafate: "elcalafate", cidadedoleste: "ciudaddeleste", montevideu: "montevideo", joanesburgo: "johannesburgo", copenhague: "copenhaguem", edimburgo: "edinburgh", sevilla: "sevilha", singapura: "cingapura", curacao: "willemstad", helsinque: "helsinki" }, LANDS = { eua: "estadosunidos", usa: "estadosunidos", us: "estadosunidos", inglaterra: "reinounido", escocia: "reinounido", uk: "reinounido" };
const PLACES = `ac||0|1:sR7TMIhl}8]}H4Zv59OLz 4836:-I1 4883:ha+#=O 5496:ni9 5655:Ts; 5902:>NR 6377:J}'{A2he8kd3QRW@db>RSX!U8Y'
al||1|8:l@3 713:7oX 817:;X>c4mUry&m/*fh&-'B>ac3i 827:Ff+FtOr3.deJh4x 1523:r4{79}({EwVj_qk5>' 1596:Oj; 2171:wOw 2657:USV 4104:<PC 4885:ubo 5002:S91lNw 5044:0>%<ox 5085:&rM 5134:s1BGNHVg[ 5235:l}Wu_P 5291:r&H35n 5342:AhSPvNuVW 5497:!@FJmY 5652:J*@ 5656:jvs 5690:I3{EKD^E;v)sC66t;#r)[-JQX<H6m.(Y/Nsp@TV@J,RxoATc_xqm9}sK3'DWm^gUe}XQ&N9f)jx}1(zA1ir?C/Q#)Nsc/cPNP8q;^@(eYD8DraHdpA]tEUE.L,%SC=(q<W)p9aule+PB*7wEoZUM/u?M[v#t~oTl[6z9C)Cj 6831:z.o 6899:J~_ 6967:Zx@ 10052:0lr
am||2|9:rKg'^W 12:H-yNDg.-O(zI(hi9kso[#SlsYNiv)av?tah,Cqpa5fsAGrZr}Om/Dj*3g>j8eJ*S)1Vx#W/n1s~ 3414:DZk 5004:X;RAo4 5237:s4w 5499:(uV 5603:<{] 5879:[ETx9; 6127:j'( 6386:JIUv<qU5vN1/ 6391:hKvcB&{mx+^Ra9P 6400:npyo/[wM8T[Q#}bB5x_Q0+pBauxRNn,>XBIo 6804:r%J 6832:eh3
am||3|11:%;G 1615:4?& 6390:z^B 6396:'--@OEG5CBl=
ap||1|37:l(kdtwy(#nu/;z( 3388:ro> 6412:UB6f-B20X,V%i{)cJ<p#mNlXQANN,q
ba||1|42:ZhAm*ba}T,fm'#z!s;46Mh&]h9~/s9Ul3mqj2)?+kwWfFW/bX%72{F 714:H(UDj}A~sGs( 884:)-'++%IR6P'2vhMzs=bIsvE%-jLp{<e'=Zvkt53H7[>Kc0cU=wb}[RIL]~*Pp81 906:zpM9myW^-M0x)0}yBK_UIQ5%>5V>KSe6A 918:;MIx#;}5EM9-9.cjq#gJK8rNI+qPe)lj] 930:hYAh@B^hJ/vsODP)P[-3HO48;V9[{k.+_ 945:ro>AYW 948:@_]H-s 951:9}lz.C=KI5Ow 956:qMn 1533:J@I 1535:)7+ 1598:t5G0+T 2005:xsi 2029:oc?Pw'lMV 2095:v~^ 2145:F>VH&& 2172:lHt5016k} 2597:S.? 2620:XJ1D.' 2627:1G8 2633:({&{{F 2642:hf( 2656:h{V 2658:BMEDuvb0A.2oo/]6O= 2701:n?1I,@FO3 2715:Jk?tr,f-] 3033:=yGF*> 3069:)yS 3135:*Vr 3140:#7hv1~ 3151:.^^3R_NuNoY~ 3335:x?m 3347:_e^ 3354:u03 3361:Pt32o{AqPD+4W)5 3389:HHdN>jz5.'!)Q,@ 3401:a87K,[4N616*1H[ 3415:f>lFSz 3429:qbK+*SMzot,j,8Q?{[ 3449:@FDotCnQ)0%I 3461:(;3v],d4tad0M,JO7M^Ao_@l 3474:0'V 3503:UF;]UWmSA 3516:7[c'0KO#M 4105:-9^WMc 4134:62) 4143:Kshh}V 4147:I]0 4733:'d#@Q93Jq 4741:Is8X7EEzw 4746:B?y 4751:}aJf;= 4754:D669RB 4780:=7i 4828:M7t!BC 4831:9/trrn 4837:)-ghBb5=Q~'>WEJxI] 4844:U74ICrC.9ZnjiR^CZPTqa3Gtx[#1G* 4882:GUo 4886:6MAajgNFT]LlD!Vg_m6khXi>MdO)?psa47QdEEJ/U^&8zgiTFX=~+'64^ 4937:I7QOvY>R^]OA7BD'4U 4960:>w<I[KkHxtY'h^{eO=lfFDvMT~TfpR+B=11WB,#p4o@?-f^m 5006:6(aJ6;/z;U7LIRaSCO=hd/{9./! 5016:obqRNn,{[]K' 5046:Mmo}mWG+I9WTheo3ORwT#Jvo]zG;njcv^ 5058:<oCq>-,Y_ 5137:&wWXhU[vYO[O(Qfv%%4>^@FkPxY;l;)];U{t0~ddnrTp@U^y-d0gZ6e<+nu,3aq.ou 5160:e8o 5162:O^#t)-&HV{lF^Oia@&!19Yw{aPS]_<j'oxA}S48{s?g9vgMJ 5234:47R 5238:mb^<&^j;a0Mj%?hB<58Ck!',q2_ 5293:IhFDQ28q4GIu[(k%BKEH<mPsG6[yw0[a8hU^r8<O*ag25-.c)dx*RU 5345:r8kptS#4zM93Y6<bWnz&=mD@yn!iEj 5501:E{A1VB'=#*LWb8)M4!*TX-V~6mj6^ug<.D>E?sk},WeJGL]1j!/@L/EX'Oa} 5619:F.y~^lf8naIH 5657:vnjJM,T!2TkR9Pb 5746:.T#ks?P*>#@IQLg=U85+LIZ5zkgIEvT+x?d*y0)]5.=}20'H3{]P[j)aHQj0f]Chk0BiC 5770:>aDNXTsZ+L-b0Gh1%pKJtYJ-O.4j%z#kIkjfR[z~hO'7&WZ6uDePz2Yg~K7p~ZYwLY!Vv6Pl 6573:Jfq 6753:?iu 6761:!mV 6769:![B 6784:]tE 6793:{VX 6805:<D3 6808:EmD 6833:nK(x^A 6901:Q%ac*qyCH 6915:~ca 6927:_(, 6940:Cq7 6949:Uz8Mm9g?mSv>fdS 6968:3U/<XV8!O 7680:<A1 8520:&4j
ce||1|60:x;p 957:lKo/Ef?QRFJ.P~,+S^V@-t9Enx%&W3*O~x^Arh8Az{hHF_MxcsG!Y4+v57X/KB/30tp}u4gbT/H^uwy-],_ggp_Vd-RcG8?Gwgy>/RR6S/NZ5hJ!A,U4~NQ}9,<3xR<*}{D- 3035:p>F 3142:My~k,OwQB 3366:T5w 3406:iJq)=P 3417:)@~sxa 3435:-Nt 4747:B?y 4756:Qqw 4781:Ka@ 4833:H2[KAE 4943:S]z 5020:zxK 5061:t+DKm}7?-/9n}z< 5178:0F~K*KcW&0,(Sf3PoschN 5247:,v2Z+S83a}~ZIZQ 5311:)}@ 5355:.rA!>R 5521:]URx>L5?U-RN]+GLhD3O3ICrXDa(h; 5623:239WP2A/jFbNe_l]*EH#qYnrBdg 5662:'vuR,S 5794:c}IdjQXN%u.UlF}%QhCLdi}Kt-2/fOY'#.^G4*,CHfou#63]9>Wp^zg>Hfd-21^bIUl;[k.DaA^Fy(>fGc6[U!b;[%N5#^j?,PACHe-/%kDIL{yyB6Gi>OD6@[%13Q^OEj6?H_<@1jbp=8_R,'2f)i?fe<PTC(xK&_a,7Z6(R5=x5U]UXH{5s)E)U{T~'D3'.e7uw]nND{<Xxv^WDT/s^SLbHg9j>uSdTeb]7M}^3!l?5IgT^pfFv8q~4?-JJq3 6835:PN>FsN 6971:;z0~b;TC.
df||1|61:B{Y 718:xzrQyGd7kL5% 2091:mkB 2147:OsO,8Ql[6 3394:*;)<Am 5021:Z!) 5252:ml} 5357:_qr 6916:r~A 6926:^zd
es||1|62:nPp!Y_-0Sw6u]hb3s),35k1BvClpcWBu2/..Ky9pS!&aYw/0DZ-Z@it~C7+ekx<BR>=Ji 722:W)Nn/U 1629:Adk 2016:ijr 2019:u(v 2032:eC>EQs 2615:@(P 2638:~d> 2738:t)q 3036:DY- 3067:cE9 3367:D%gICa 3436:zU( 3457:CSL 3491:!O7 3506:E2y 3530:38B#/byyo+kDqDUO62Hf<x2y}H}<Q_Rv_;@D+%]d5sE7]=;W]8a<@p%4*SM5uAlbDj&f(jQLn;iXP2aVJ 3558:5x=!+NN>>Av9K-2J]Ncfi1T8bY7-yg 4148:'Q9 4855:y_T 4905:TM8 4944:?qE 4976:OQU 5111:-#IA=Z 5253:EPp 5358:0@[ 6128:z^e,wM 6754:jqc 6781:!0A 6788:RUEell 6794:Im9[X}<Wv 6904:&vm 6917:NYn 6928:TV~ 6961:c9T
go||1|85:*{W]Xf*o!5Vl}=Ad+' 724:by~3#dcxj(!8[m< 1004:aJyw+N 1007:82u 1010:fsoF8q(uByu^(CtUvq5/U90YISO#g7*?a?fe<[e)*WGNHL5% 1027:lFV 1029:{36X?6 1539:64lCdvTrt 1600:J8' 2006:YlMmB??>? 2020:8Ar 2034:;oi?,S 2132:6Z1[A2 2150:>TguY+ 2175:=_X]zG 2598:(gz 2622:jkgtd. 2704:&a? 2722:xnXe%bsFdbi'rKX=k*EM^98KCvHiK}1(6n,bSnpBv^xEk 2739:pncuI%st,@p8Vy~t8kHc[bYP>B?Pt; 3116:[wq 3325:wh! 3336:Vls 3396:mKw 3458:U7L 3475:[AJ 3507:Eg4 3519:0,- 3523:7Qc 4107:Vk'=AC 4128:!Z[.A6TdC 4135:2Z_ 4149:2j27gD 4736:j0.6{v 4748:B?y 4757:*m-Y4E 4782:5DIAsI 4793:)B& 4856:#XqBY<CLk-/iyFpQa<v3PMown2Mk5v-dg 4906:*VS1+K]PbxlOx's=PG->Y 4914:](2QCS 4945:(1bSFT(8= 4959:TS? 4977:~5lLL3HAKmsWolz 5022:*=A97?^Lp 5087:q2~Xv.S(?.<6wES 5113:=601A>?;MI6qW(3S%90fm5}b~+'cu* 5254:<{}9R8dx]C?vL!?IUZ 5312:[[vc8< 5359:y^3I9B 5382:2<YUZ7KF6FhRQsZmsj8At6icCLOn[I;1CT*B[JaJ#[@3)~!1<jtf_;O-KFR[Nu7SPi+=y!~1bpDerF@U0wfbskX^9_6Htk1^{k02,,Fb!!0V9kf55pAF@)OmF,,X)p~SEwm,sxLpYl42Y,VkHd<b-[YyNI,@b*JrPMx<_F4iBtcj5y8ztT9lpAPK,Vb5JNn@4Kqu!63o[H}OaCoz'oLb}e;FSY-9Qy4IQ=1@Ia#EY(LAImAGwtHecd;ZOM+c 5600:U{0 5604:azQ.=0 5664:JQ3 6837:Jnj 6929:Ltt 6941:pcW 10048:s[} 10050:swn
ma||1|91:mBRO@=a+/pGn 1031:y2oHQ{DGKp?StDOwCPkSu[SP3GmRvgSF=J;LDnR/RnQZ<RbiI,B%}iUXh<5<CAMS[*hmiCeVv?RB,#tz#FA.i[!]UWO7M*Y; 1067:T(4P9(q6XE_j[R-+?!t)qytOLfa 1544:lnqd8O 1601:-&DVuP 2705:JeF 2718:-p4w<cZj;XiV 3369:;2v 3459:B~c 4109:Iueh8J 4203:5%=^K( 4867:d]r 4916:a2{9L[ 4982:i6}fEP[2},<# 5025:IRu 5066:~FgzK)?}LSSXmVW 5185:q^MOm'qooTGJdNHE}nPFhX(DH-M 5260:z2% 5314:FF3-SYlv.gJTJgkk9Y.~kZ=O63% 5531:J3t@F_v1q[Mis;D 5537:'qKf)>?AT]L' 5601:C+~'0T 5632:C28&-2 5903:F%E@5' 5922:U5yO4DVqYQAXl/[i*n&eAzt1_kB#6^(NzXvle2pCzD#N;}mWyhvpT_;kO3Pi<g/0nVY*eUYHq4_dI>H/?LL38)50(2et3PHJF8(szQFBxkNfi^30e!ElBzMU>uSW<bsmDHmZ-m(eA%12d]g==[(zgDuc0Ms{7C~}3iK9yu>50/Fb[,1[zazNwB,o2Kp/798jb1CScSH_TyA>9qu+oHtKLJreF*g6g'^QUfAu_7Tto#l?bR9KT=3c~zX{{ 6130:Cjb 6574:/]I 6580:IalS0,ty0LUFR&i//&UxiD-Df<1Q^5iG{LdPzVTU1ucY# 6806:ANt 6839:re{tXsAn)KX(qc<Fz2 6846:ztEY5TUF>#{5qb9
mg||1|95:%n{ 97:85*xKK-p{5t,sYe5Lk/c%;~cEE24J)r*Gi4c+kDbrzYFehIRCOrWwy(^.7iR-JQ/lg?wwZh^pwS/%#22[Tw1n./F6.xwYrD&.1C61j#/FhaW(EAUm8[abwD^wCQ2,,z7rpVZ<?43_0S/,)~Lu25F'qdG@?[l?aYRg@FQ!X1aC?v@NmI8,Iy8*~T+/^75g5igWD@w>wa-_,;M^Uq-26 168:sxeIC)n<EnZyLOmqT+c9TqtV}+*#02g7NwN5QGMz}@)R2JmD@VOT%q]lysyEO7MN[<b3%Krf<wt9&8 195:PsH[~i2>Yl&gTw,VEQta>T#fY~[0kV0e}u^m*LyzF@-s[u_PQnd 729:<fC 731:'xw!-8CKyU;cp)%n{/&V9Y[MagoL/mdM0QeLFwMn3YlWb;nL*=k']5 1077:{A+[p,9ki0ZUz7b 1085:mM7 1088:Dh,*08trR>YQ(/1;R^?{J*54<2?)TB 1099:VI[cSG 1104:mzX 1547:['- 1603:4&4 1616:7Fuog^Il@=S@wwf 1628:=Ag 1778:#onx/70IW 2012:iWT 2021:#LT 2026:,-o 2036:SY!'N-.Z}'rVjrh 2088:U%3If' 2093:,0' 2134:!bY={blG[ 2177:~}! 2586:]RR<h3 2599:-zHe%batazkgfCvpUGl^cT==SJaVY* 2610:<R#_X(l%) 2635:Z5W 2639:.tp 2643:dxD;'+ 2664:*>M,BiSec 2670:MS&%E4 2691:%wE 2697:8co 2706:>hBQRz 2713:z&j 2749:eA2.4Tp&E_8J#sJ9KGudO.v&wi5 2784:@[#<8=}J%bV%fp9.j?Zp7,oM;yfO<7+4CRQO{Y*Y?8KMe6aU 3117:N-J@NK 3120:F]=M*>M?j 3320:eG6<I_S(Y 3328:tA?g)?Y{W 3337:Wad 3346:PxY 3348:vkJ 3355:pobXi43*M 3370:?+D6-f1O{ 3408:OwPKmr 3419:&m# 3437:Ewb99+ 3453:!&G 3469:{9H]G- 3485:fO@ 3492:g%a 3520:i<r3;W 3569:*S%G,4a3e}-{gYe<cZC2pV5AdAWGg8V.xD8BO%ik/U*Z[i8kwM1yb+#UdJKn5c^}A@LEB@mM)7t<;FKuTQ2@!/RG/vvN.N^6zv!=crdP*%gC&gxkvTH!^dQI~nn9w0X=2.Q7[nW'%-C&<ul>#C/XU<sE<[>SU)9dZJZEMVH/D8WEehx}!E2iwangQ=v^W5~N2OnY@#ohj08NInw?l{JWP+/;U?LR,;EK'M!A+FGy[6I'IZ~PWD&Tp.7/tiL!Mjm4hSud5vjFiJ5ke8OYD[2yG^g~aD0>a4hqE_FXpA^C/lruyV-D(9O8Ntgct5ID{SkSLF]S)e5<Nq0j#TV~~-sZXhY6Ec{[dzldhBx.E?[qgr!R%B_eJ<-AS*/iHzifmeSr1(cwY,uCM^t18L;z+~NmMLRaB-d^vZDTY6hQ!is)AD)01~{Wi.&(/VFr.-vE,h0ObKDV1ll~a]j)rPvF6m&.mf[BTnt^J4W3'!JjIS*5)>Wg1p6R'c>{ycmZRb49}EBex3BVBLszqU1g))FgxOx)-hV(4zA]T'_8zUJ%'xE,jNy@[NdG,yS'eDGkJtGkVKN;b~@}Iq.P2E12E{=uDldZdE,y7njXIkW^~)WrN,VOZP7kb.EY7%*.k>O2l8[5+!deaUUsB%?8p-fYPCT83]LxtEgs{VAmN8=3IIPTlh#jl/61X2[i[w-s2_(~qi?QiD+)lOk'o]{WTNFm1&x~y^![2'XB9f;Myr?P0m!K;B!sBldQ%UtE_jCUL'O{590pEJjdz&%XE<tc8d6&=e2(-fqs*8g-3c~vW]!6XS4Glr4).c*~2QlafOs%p'6F(M'NQ>{#[>oQk8L0WaWv]g,Y!M?zx0cMqGtRNWwcRqKvLTrTP8}3K!.O*ekxuPX,!I'FGw=~(l2N5}&6>z#rZe%[jl2DBW 3876:@x{mENVva>boh(GTb]#SI5Gn^X5j^u=z<R=~3H2@CWt<9-Fin;T}~0oq-!?wD;UW@}TxxuUW[zz(ch7pJ35n=#0.M=Dr}UYc0zE;xay3*C@O0*4tq!jbkpp8XlxR2@2Q0K30'P+AdnE_DcxJ<'1P+D3tg4/g_J;.ki#</Z?#B*0k-t<pkBa+nLsXur#L9 3940:jWA.CStP+>JH,^=Y1DV0S-zu<;WoRVF.v9UfY#6u{ee;.8/Ep/7}&h(Auz<a@BWqO7a6(=lwZei)6U?E_RXtL*u5u4]gT0H]RSL][A&n*6(6MH7_ixYU^PAn=U36p^p{.t.PY@,]32(<QH;G#kIcYPZ)d%v}9uLSk+G5598{7T8[,'Hk;=IfLT_D#Lr)xnFel&n6K'X/MEpI;J>qKmKZRc)=WozCqt=yc_lRK2,!KA.SoQ%n?ds~#A,~wBoTkRtrmJ[^a{>xDgj'f^y<I9vws?Ef1VOsvK<Te8x7A3&nR}R,I9Z,.oSUZ'%*4+F3n~Q9rc)oUZOBnt{1X49D]j9Wy599gjr4q+(II*?ATFhkxP&b^KR3w=gb{_RefcmU[YSk[V?5c95ML=~x/Rz 4074:M?mPj+N9SN-oo]O)eH.P7v^6wWO.9IOpt!P'09#1bY9WD+9y3/YV(rgz[SI-!pn,42w68Rr+e=pl59ua0 4102:ys% 4124:Dw2 4151:vSQyw^IqPiIbjF(QZ8T9YF.^)?u7ZqcA5o-M5E/_H]2B6R<}fR?57MHsl8#] 4172:Q*M%&n.Z][EtTNyb8YOy6E5kw56T&+Wa/]='N7?QeSy=8=U+dQ6Rg0nQD;zv 4200:?,x 4738:,jn 4784:7cy 4792:CM2 4794:iuyMkV 4798:G@eY>b>B(a[6y&z@(<Z>JhGP*uYx.8iCjp+(q.d7%2TId 4918:;#3n?c 4986:akL 5026:?rL}j[FF- 5092:9@,J^t 5123:zFq 5541:#?D4SS 5653:I~v 5881:um9u32 6131:{bFxbi 6215:sEh2yR 6755:{C@ 6762:ueH 6770:,ZOaW# 6790:cl? 6809:jC[DIBiT,^Bgvpx 6819:PZ~Ay~q[l 6851:}><98V 6905:E[Y 6918:w@lOrx 6930:kxw],j 6938:y5E 6942:Lqm 6954:gZc}1p 6962:F8qJQMc7R 10059:mZv
ms||4|212:6m.H!<A*^F6lh3e 749:e3UkHx?!!2S[M0yXoX 1108:2qb_&rT[~#Udpp~Hjamgp~O.urzf)3zwwF#=DD@T7^5RxoCm 1125:(N~r3K1=S(9}^OEy@eR&.CQ~(ApZ}L3K<I,@wZ[bG[O[FC=L9ra1(#eNyKtL 1146:n-F 1148:Ie,a*p 1152:W*QJ;cT&->aQ9Wx 1549:3/[L%j 1552:^@9 1604:(}# 2041:Q3;DoV 2139:UAD82d[7k 2152:B%0 2178:lCS 2645:FGF 2672:m). 2714:FaD 2759:bBKlPd4QJ>hy-#85}?'ob 3114:%P@ 3145:HSO 3156:yQ_XL^ 3439:qz9 3454:()q 3471:MDN 4192:R~F 4759:0Hx 4791:@nO 4796:?jo 4868:hl0 4920:rMBG*9 4987:c5) 5094:}d0DO%z)n 5124:Q[lwU! 5361:?2v 5543:Y)plru;oi 5607:%R02+a 5665:!Qu 5883:{NQ 6772:5El 6797:B2G 6822:Q<q 6906:'{9 6943:{r6
mt||5|217:I^R7e24LK9fyCi?hac(fPUY# 755:<--crQ4(URh_]<2 1157:/qO~zv^V8CZdhBu'%-IuehG[e'= 1167:X<4adC9PC1BjLEupzpWai;Q) 1176:MN>Y414wXI@JN]4sh)%Lf95u(9l 1190:e#s 1553:M'Cyysi^6 2043:@p= 2153:U.VCKJH(@HQL 2588:_yI 2626:#)@ 2698:TMh 2708:F,G;~* 2766:}C@Q~*96%Ah}k*@~YkQ'I>nWJ{gaqu!HId{=+(vi'=?HmLaxHz{l59 2800:nSA 3358:;75 3373:o^0+3F 3410:BJ_ 3455:daV 3508:eGO 4111:)Ac4v] 4125:/;= 4193:bZr 4739:h,n 4749:9V[Tyo 4760:>g# 4766:)QMe3heCb#bWPLJ-Vq^l!w#)4WFk'( 4869:ji5SN}Ib7 4922:281 4988:LSL 5029:ywSGjp 5097:CLO&A}mAG 5127:F-+ 5261:/U* 5323:7Q< 5362:;WiSqkl]f 5466:ZH%oKbQ0RpoGw?%qZTP/I{9kTsh.C^v(]VUN},3g~9w;WM0eFRU7ouH%<A9sG=&o.N;Zxv594lF!N<!jonQnN8Z 5546:Z18 5609:5K' 5905:12< 6791:#8T 6814:h7N 6853:f(D 6932:+kD 10015:tA50_6b.A 10055:}6}*<F 10060:,}MB*b 10064:_g+%Lk
pa||1|225:G<YW%ZV~snA6gU}v)sAdDC66F6[M/!Oe4W,hv0{)/W~2pz#kd%1ARWWEzQT2B__>Gw.X'wX2w_o1V8_j}uYi5vgH2k 760:SZ5 1191:D^69TkJ_X=YiK51kO0 1199:0l#{qfpDCRUExy[#g*}+4rSw 1208:R6S!0SM3O 1212:O^V 1219:7ZB,LJZK( 1557:z>v 1559:>.7.)Ek%U,s-@f> 1777:Sb- 2157:*Z6 3375:Ek) 4872:!zp 4948:%0J8_< 4989:T98 5031:_'Q@l& 5100:d[#Esm 5194:sl3FqK?1Qf{Q>g# 5262:-gu 5365:Q#s 5547:?;uf.] 5884:J7] 6422:gAl0)PmO%ROygFCZQQk*Ukgj-j)9wsr*e~6#kHx+]NA+lf89o;>Me)ZZu2>4W~qH2sXIEy}*X;PJff0W~aP3f[DcJKL5IgD>-/noC}x=_3%sHD@,9B)1VrdJ)b&.vv2dou-%/;LfNRYi.6d~hOL#ymRlr5^3b2kk-Mf(vZjKWaGIhFuUI 6575:>SR 6595:/(I9+AX1dt1F 6855:eY5nN%T6uY4>/NQgBs 6895:9*r 6944:tZ+ 6974:qFP
pb||1|255:d6A>?! 1222:45B0.r+cOvf?F(hq#zO.6OZAIq8^dnmO;R[u4~V;V9O7MtKLL%0pc)+tdptKPz2Wo4 3338:)Ws 4923:PiuH@D 5033:h>(7M= 5071:b<L&b>*Y;0zO 5199:<#<PfwKrfj{/ 5263:h[}b~8PAN;&^ 5324:&>^ 5366:H0w!0A 5549:B>jx@FFso>s[aN?Lk5uVW 5634:[&#U*0k,O=mII%^ 5666:WxG~gCnd!l9LI%TGSsXaa 5885:S)P,V6?yx 5906:NM[2@{ 6005:iv10~aKM16Z=OmzjYZO6t#6rUEO{Efttg5liNoSt#zu/0^E;ys@C66N3.G}imkB_2V'%-B~Q,>O%&r!{3bQ%Q6/G)H/-Lvoou#+Umi9EGb+mXITB6K.LT5IQm(;]5.kf4~D3G]Zl13uN-o&7u<',om3Cdc53A6M@u*%cRnp#+pgvIDbsJAzlEV/><Ga4PfTaTftB{n&~pX#<.9koo-!(X/3&T4<~r,H4?R1+A10AA6d#3W<W!{t;KF@0moTT<d?ktyBAw!4G!s(@'oztqtMbFtO*zW25;lg]<tkLh@eG*tz#j7u%mM>V!!a#Y^]+qa,[A5T^?P{fh*(i,eCVcq,-K9lNa(?.y1[S[0Co3Y;W)s]M%E 6217:^-Y 6599:.EI>N7C(x8bxRW0F[98J>RcGKDml<I!&Gvtnm([][ii[!]UW,{[Ugew_oEg+coX}<)%L5Mv'*!f8QaDd]1C]fMB'J# 6863:bDi 6896:l3g 7366:_hmx;u 10058:Wt4
pe||1|257:sbLVit+BD 761:X'N(Xxt1rJgoigR 1244:wr?7p- 1247:-nU 1249:0[JjXmz]{ 1253:Mcyo.!494s'q 1258:U%lF{,B(d 1262:{?wVWWLzF]K(FsoILQ 1269:w5?>YL 1272:3#p 1275:,*C 1567:7fE 1569:FyI!SY 1605:>^t)];aj(X8X 2017:e/L[j0 2044:H4X8Hv8Np 2086:EChGkV 2159:L?h 2179:[@o 2699:K]r 2710:_PA 2712:MdO 2737:kHx 3376:{36 3411:l{e 4136:Iaw 4205:8j0 4740:}b! 4761:L,ae6) 4873:fMB 4925:{,pYk%~>v 5035:>a4 5075:fNRGd6 5203:dRe1<rBFIB)/1Z-}q4 5267:m(;MyXcqu 5325:vtn 5340:f4g 5368:B>jTPo 5556:>@!@e2ew,lN6fPw5hAp.]!-,}q%u!T9I(6O=!4> 5639:?t5V~n 5673:,D}dA}Ka@Gr.<U@x!@63% 5888:;2v 5908:+X4{VaRIcTGJ0C+K;N 6133:Dj2 6145:oc&6dRi}KUT[QZJ%NVt3y'mHvopwyhGao!?F8n;G+N[x1v3Yv%Y8R1}<~Bv}N;2ZN}lWrkV4bc2>d565y~IqCMC(C@BF2=2YPWqqs*eOA#q9qGG+fZ0#Zi/'58@2a~=mK7Q'N=M?s#mba^z6?!IAWL][iuJs!0A@1VL}54lF9Sqm'{nr5k;.Y%yg0vp2U0,bkb0}ASTtUd8zOctDR% 6629:2Pj!l-Q%aX/L,DV_/)DpG_QW 6864:RvJ 6945:4]g
pi||1|260:_2V1%]y}'B#CksI 1277:3@+Yp@c<Ly~K=uDEFbMDNLa@Nh9C1s)~@]Z.0D8xml 1292:viu%5{jek 1296:;p]B%T 1572:>GW 2669:_X2 4786:@1V 4874:d;.)3- 4928:%M)SY? 4990:/]e{j0 5036:7~E 5077:QqUYQk.2-D?jG)j 5083:HmP 5209:Y<G~p!'mDX*(589jQ+=0MiRlP{! 5271:?W-6RpYVTY(OgF8-*Fvfop2D 5326:tOf 5370:Ou?%b~ 5380:9Oc 5569:xIGc4mpI/m63yG^<F'S3RuVW 5641:HUD*7oJX8y@MBb4 5680:ec/hnaf#1 5889:A{^]-Zj1} 5914:Qi>PWq 6134:2Hoh8o 6218:rijutBr,8(EmoC8!m.u>t~Rw/@04sY%S'6'z-TuPU*XcPL4zD9,_)1@P)e'.T/qCcI;XPhUVc0{fMpK)Hf5~v0c/<.8Iak>~z+Zn1Fyg5'=oTysIO4PAs[rh*+{IvK_HLMw.W)51WtrhY1nYty~hJ&_~^}U[#@hC-FP?-kQ(GS^[H,/AE(mJ2T5b{M 6637:fTZ(K0fxsyrTqZ3QVT]Itd_JX?2i8rB?th9B[/QY%@4=_H/vz.n1d%(C'e[s,Yfk%@j2EKk.fY4<-K!5(H~t6i)_&WQQ'G_a*-P40.(m@WPYYF{~{v;?qL=q!BK^NOxaAHL5b8o{mCxOM~~ou6nSqk8KI@WH%'w22tQ>ypu}p[)4~m'dTBntjvF(!sCcBpJle#s 6865:-.sdBYAn.3T~I3(xh!Le4@;sX^@;#e 6897:~o) 10049:,v* 10054:V08 10057:x]P
pr||1|265:,Y^mm};3+x^AhR%f6{r{O.#gvXxOe77bAl+tJy+E[Ykm!F(HYDQ 766:l(f(XkVYG 1298:=c-JnR&VyQ1KNv, 1304:pp~,1O=p>@D*rvf,<GDy}2pvc*yE8l>_b=_Xy8,h=l 1320:#V%O[F.oNKt'3+sxk2Vq9S;+>]MbEbb3= 1334:l!j0CvM?mOXdFSN 1573:.dS[zI 1576:XgVu7_ 1609:kO} 1625:x-ScWTDoY 2047:^eIX5^b1Np[& 2090:kNS 2180:d_& 2589:_1x 2617:e=p 2628:t;uM?oyT1f6g?{u 2636:eHR 2640:;N2 2646:Pzk?Ns)mKMzoi?R].z5tAi[!c3R#)k 2801:&Zt428FoI#6ri,,8!9kV;Y;u+kD2qG(KvkRv?j{,7;{+xFhWNjx08N%GSM/!8yC-Y.!d/63T*L,}mXRuLNe.m@-rNxzaH#R!.!YMcym2ES*cEhn-CY,CMC8S%39@ibm?C(C{8.OMJ}MdOyuvx0Or#76KhS-?wM8D>S2zW/Gx]zGA%_0;1xU43/Rm+yimJm0j4D,Z+NalSCwe*^,C;'8unKo_cJhx<_e>un)m*w!<W{]A}X{O.SVp4zUIWiF&ULY3q'WMcS]xduRh]6f-khh{S?5N-Ex7K&]<gKk}CJtL3gl)f>f_a39nZ5dELEOAnXrAvA.x1d7GoY]}HB')}48;Kxp2U7yN6+}QfE,vbN+}i5u@W~=?Ff&Kb/D!Q)ITOH3;RCR 3068:<e8 3126:TuP 3136:0jv 3158:n-F+2* 3323:WYYe21 3327:!@e 3349:jcT9'Y;EM 3377:{mmYSk 3398:vyn 3420:0?MB6*O/T?Bh?F9E&VG17 3440:=aK 3456:a*, 3472:(G@ 3476:&s>-RJ]UWmcR 3486:lWr2y+k.^O-~ 3493:>hyPv2 3509:xs6sR7I=R'5U0+,}kN 3524:qh8 4113:4sYvn._N}w1V6ie 4137:fp9l_}h>X 4145:P{s 4194:X@gX-)]C! 4206:Z.6 4208:pVs<S7trW;2<H994nck^M?Gx#UdduYjvszYVv.1xB%>[Msbnq'9ajf'%-bhxqlU5Gb]ZNiTxZ7l)N=YrsAHQ;gLQYa#=f]vF(baOc3I)A(w2I.NL9D/B(DHM7=P.RymDtfj%ZxE+&U]n1j*xAh}nuJMibTMdTF<&8*n!q;pk{bfcsGFb;KNe's3lg8ew-lB<vW]S&6cEw43qGpKJ1f/)h-sZc5c[H2wlaLAr8-XPFh=.Esmta.Q^l!g=2cFf)zwk!*q.]BVmX>cGb~2viHiWNmc)BGlftG{VZtP(==R@d7xtEKHM^2Ln'-_/L2_j8Afz,W.S0[fVqcL;hhBjiZ97tZxG+4%~&hH}nSon1(SDM6]GV]]RW}(bR)h)t>b>5 4787:d8e 4876:0In 4950:UnXd-= 4992:h[6 5037:o_w 5102:a}a 5279:pGk>tC 5327:X?15_8lWb 5577:hT) 5610:%r'YoA 5892:R&/^[t 6136:Cj9tC/ 6773:+K)NuNGNwgw[ 6785:US) 6792:t=x 6798:E12m2n 6815:i,bAcvVT6 6823:jtHwf%IqAv@(AQY 6875:W])B5P 6907:qA[l59 6921:M[bpDCPh@ 6933:5oS 6946:y?J 6956:(.) 7365:P=#
rj||1|285:4~~ 287:LjWSM^aEb;2vk)cEaS 294:08N5>bbIKP?qPOm33qo7!dGvEhV!7DVGWY{Duz'1TnGRBdFJPX,Fn3hqh2ls.<-9?^Ff+lj2z#O*j-60(!-!+b_+=D?BeptK)&,B?L=b{iiW/7h3Q0X/K 769:>;J{RHWY(^@HpBx0@[gR# 1614:-0y 1630:5Ow 1781:tpQ~J%gB9o78b(1 2010:f3R 2027:m63 2051:,Eo@}S]h.D<[ 2137:KP; 2667:wa=?t* 3070:ds* 3160:1kg7'iuXX,CjjYZ?_R<l/bQcB6uX9rpXJvp(][V{G,QJQ4-sWUHG}i1JWxX0AXQl-ouRbjE/]/MpQZUe6hj<Dc*F8qk7,vE!O?z}ZOFh'i/41%]m9)<sWw4lE!XPer^m;0caLA!?~x0%&G#~xo;)<3.'HArcrGF/n>],cQ3y2b15ncAmOf+dZ!o]BEN)LZl_;BElmNWT+{UXdz)i>I#/+WEz]RRnU_.8j*w>3rau*XF2,Y=P#7R_C(?=.Vl^e&oJ]Q<xc 3248:X]v0IfjWx+[>Qaw+Pm!x}LoYY1)pIKRO6N489VC#WNN#ZNw4I~rhW#+~c{RWe7&76Wp!9,]z8}gf(v>Xu*F8El]F{h'G~%6BJK~YXUP{X#9.kx<=cGubk'UP<FR~>3vi^!OzauaL~hX;y@f~InKR^*Q,j}CJAzC/y~JpV9cz!0Ap'{74=o/]-K9KgI1G&?ATmhwkM?fMBPsFVPE[RvY0ZB9v 4101:pHC 4797:T'6 4877:gS)=sz 4931:{36 4952:6m.h.z 4993:NOV 5128:/%3 5578:n]Q 5612:{*J 5683:fK0E{B 5916:!P' 6280:}8,5/R 6757:xaQ 6764:Uk>WEL 6778:c.y 6800:e0+ 6818:L1M 6909:FeG2TeFUT 6924:[*p 6935:57nRJ[ 6957:p=^ml}+?!
rn||1|333:)A!tJx 1363:1NnOJ,d8' 1367:I8^o8X!Vgs}T;%T?AEHmI 2055:b+mcj^ 2163:j5, 2590:aI=N7V)7<}q%S]zYu8!0A 3123:Ibf 3427:1Gb 4835:aaU 4932:-WO 4954:;br 4994:VOS 5038:F-1 5104:7#S 5218:vrWqyU)<!ib&9!u(SD#FVc+e 5281:NoS?V)6vw.=7 5330:l4pwao~v= 5579:bQM4gn 5582:[Rm?WdoeU 5646:yw?6m.}o'-WUMF-BM- 5685:ZLi*65}55/sW 5894:{Jqw=9gdi 5917:21QRO6 6138:0=(*zW#D[(&N 6283:>O!C^bjC]^tcCIT_2V2PjzJl6gG<h7<'n[zIG8>S3y?^-sq1hOEq*h/Ai2j2M93mT+XlYQcEy3rHb!,]E}^?@M-Fo.WEzQ]VbDS8J>igp5><'Fi7sa3/Eml}Cs,rg{.#.&?z%B3>hyFlih3aA6(_Y?fR4'4UJWkM%E 6576:=nOp?- 6702:pfj(7>PINJ2QB%U<AwguC_Q{m0n*5(8P>87JiXbkq8giV35n^awsh).TLp/7Wvb;Zq2X#[{kZv_3~rL]1*_!us)f_bo/]fL@Y4a&-2p7O}k3u_P=]/ 6786:1{D 6877:!sTsP2 6975:BP_f^3 7862:*_2
ro||6|335:!~T){poxIN/PT}p1Pq*C>YWrXS?98jzSY=Qs 2673:wKs 4118:mw3 4201:)?,q;b 4763:iS^ 4879:7H# 4933:)F{ 4995:WQW 5226:X?1WN=p@TO=! 5285:;zPlq4 5333:<14 5372:1vR 5919:aB3 6481:Z0mWwywmQLVE#p8_9J=]b)6=M7p<y'TM7OAi}~0lq!k2M//)OLF7()tYFB;gN7/lSKs>o 6807:I(x 6879:SJi
rr||7|347:mkBWEH 5334:S0q 6504:'-W?S9C&<SVJL>&-RN6euc=3E{cxv-EG0JOU
rs||1|349:oG<B}8_2V)W[x~YJ}~]2l7!4a0N.6XIRd^/4&3}5H7n6=QaPj=]ml}V73q2_cZ[;%i~Vh 776:#.01<rF_L[j#<%8@5. 1376:p=y]%q]Zmbwm>;_4;#x8j)+4*P;l{1 1388:F9% 1390:cXr3)AafrBn6SlsYn4te%Bhq 1399:y#.h}VW6X5Ez,s?<+a 1406:F9WEjV^Xf{!z 1412:A6<<z}pc)/+C 1417:>p7xuMS(b 1421:mXyq0cHZB>LNw~*=Hsd9h 1516:Wx% 1581:V!> 1583:wQmJd& 1586:1V% 1610:rGT 1621:6kT 2011:'J] 2028:/4J 2057:8*2Ut~1Wj]i5103-c9sFKFa=4W)'4U 2142:r>T 2164:C&9 2170:IF4 2613:r6o 2616:5@' 2692:N7p 2711:2rR 2930:8Nkakd9P2'-Wb(a},p8}Pv.1BD;0]. 2941:6wScSY-S[nR.?BIs?JgZoYJr]Yf 2951:qVfAv5A2Owm'K3GF_(xs6=7fAkV<OX#YXeqA(gqh#3!^]))VX{c%EsAi4)8x0m>,8_daE1/{nUzre[<FV8>.Vw2u@6^tjiA]Ya!iJq{@T_7u*rb.Z}%X'RLNa)A6vqi-D8CFubs-86bo5R>^BRiXVv3&%fzFn,7lg}=98%o*!Ci>~J47RgwP),XVT6O@3ENmti~-Ji;r%',<Ur~}'?cUiB^H 3037:Pzc9>sS33H2Wj1..oRlOk4?a%5j0pt)oBA8>A.x']cNU^KpoMg/ci(Rbw}!_<e8V]#M6Kp9B-yjV%{PTQ't{zkm*89 3071:&X9 3115:,8Q 3119:AGo 3125:_rG 3127:s1D[li])Ug_/@2^Y%]w~05E/ 3137:~e7{q]52b 3155:TM7 3339:Dvy-mG87* 3360:/Y# 3379:l=Mhn-WIPMqGnT;EXO0b(IuDv_0 3428:UDe 3480:d_, 3495:/*> 4131:m?Y 4140:P}r 4197:7x8 4335:d'2x>UFLSBT?3>E5l1mMUCYFpmm22g!S*rci%{sa7U~1E43wa(F2Rah>S?MXIkWX+Y[tD&xQSg}MutfF*p5c+4avoorg5&%DHbCqkSCZ-ZJcEb<}EgVceC(?D<{T>lVTF[OTE&EP]Of]Bcm=E7*J;Lf;?0cp5q5sR7q[xQ!T!zSlU6>a9*g{Teh;h<'lI&PSYLyFnsfj*lba}-1.YaE]&C,7O^L{}IY+TOyrW*{'*q><<T/5H&xV-yE>URQMeF3(TVr2s0d;%s~Ki[Db5?1e]=Rqx2I&D6y>j9RHdvsKZ0VqKxe)@H-G7AsUSs>ouusN&{AJ#r]0q+s3EKQoTaRusavGsyt<X+(CKF>hK#n.<A15YyBY1dY0T@^8baz+ZcrZPv;p!4A)UEjg@b4'x78mYP=,nYB-Po#L?LyGKF][9@R(]g/0WMcK{]v{.Q97B{ytO6JMoabSU.QY+nm!JxBn*~rY1>G/3ZRNTJ!KE%eki=}[ft@RA&nwBcPMawYM#J3YS/#L=cG17.(e@Cx#UD+;YX!6QQcD1C]<#IbYnH}qfMB/i_9VZBTLE(yIeB_iV@(L#(>o8ot]rp6Ke@Kq-X0o?.,C'(*Sq8va#z9y>IUPx2Qqz 4813:cC6n<{-j^5)P[a@fP/I-]Jsf 4880:/go 4955:wkV 4997:F>X 5039:a7# 5105:n1R 5130:1eQVG0 5335:&Om@L4 5373:Q%Jk?E 5585:=ACG^8N</ 5613:w97bdF7DT 5897:UQ{ 6142:kjY 6578:T#Z 6766:>J= 6779:EWORBo 6787:m}h 6801:EK9 6828:^b;N86 6880:MHi 6925:q@6 6937:[8] 6947:5fW?%K 6960:&?y 10051:Fgc 10053:.V% 10062:pE^</= 10066:8h<
sc||1|372:?3L10@(+r/}@>FK#Kq)*&Ppo{H>-<3c/zVS( 782:I94h-WRwu6JNo<n=rl!4.#}OZGN6N2RmILak 1428:Km4IyYUwnzE>nU#ErSFyEv)aXxB#)NYK3}*aHet 1443:^[t 1445:PshI}sYYS)Sq 1622:J=/ 2067:E#[L_*Cg'o]1 2138:#2< 2165:MOZxO) 2181:APakg/ 2618:bO<uY3 3023:0T5tWf,[L/LEPSSMy]cVe*FJ~+'YO* 3331:7w4yC?4D%91S 3342:5I@ 3352:^QU 3399:MhP 3412:3a& 3441:X<H 3473:7kq 3481:IB1/=pQHU 3490:Oe7 3496:RoO8yCSMK 3515:*Xt 3522:?4J 3525:];a 4119:{Rm7)u7'SQN1{pO 4126:F4C7p2 4142:BY5 4146:hlS 4198:WBP 4207:9Fv 4542:U+[m6DUFWpy<Ll]cE9)o65l1Y>bAnCD6FNHrof3lpfDn,~xg+S^i(9a^!BTIpj>ZOfn!ph{V_X1[MZudT_2VH/-!LJhLw^d+n[g/jslST{4BLlOzuaUhCEJVBP,4Ux)Lb?W?Q)cWYUcAfEgH^CV0om}!ZNuNG1mCYEdjt@mpf8S@Fuw?%~W(1TIT6[xWfYk)}Iq{g>)9gPF)blaG)fuEX8u;]w+Q5%C(~w?GRxICHAf*;lEiOr&SpKIQWMI5Ux2.cP]x@3k.&Vh{!WOwII!gE;HtDSUAof4a?+XUnh@0m=o!XULN5hiuP.)H6MBdY?*w>{(9Y2S1iM##S8zthU^jNa=BkCEmYIHUIWM0yc4N3@{MRCcqufmYH{kmJ&j#HJG3!oAopiY?MP=#,U5P.7xk#pK'zDlpOK}Ul[t{=ZqM'}?M@^-742i)QHct_Y^]i[!9T)w.M4lFkc;Yc0nHw*9kIG]rM2~/tlXz!O),O-RgBnM%1Bfhu8VT6DLDp7OKlfc/M=ccRBbLl!,_^R)h,9{;q2f(''K;09#E{>LvsITe4Rr=%E/OahMPv]mq%xJ-b 4744:?h^ 4821:odTF.R2FJ*S^=H^[>,Q~Q 4956:E_s 5106:[-]//& 5109:N8Qn/o 5287:aZ+ 5375:=L_ 5588:L*'Us7 5616:'%- 6802:i_f
se||1|384:-!jR>;dJ< 794:oom 1449:3XcS91.A6q*2h>(BiGY7s 1461:p3~{gJ1f;fs{ 1589:02Z 1611:Kj4lBe&NT 3413:[&5 3442:q4A 3484:h5_ 4998:8T> 5084:*ih 5231:rhO 5288:'5_y)>5Ld 5376:xD%7/E 5590:&S;~;- 6143:?t5 6337:iG2%Ff{JqrCH2-qkF#a45mPR2zN>ZgmF,)&Lg[Htr/bKJn@FO6T#&jSUTLx~7GJZ6(L+yJy4Vq9Qn4Zv_?C*K-8~JY'j,9T)MIG6-wf'x~+'Krfya1mh8ed{ 6758:wHr 6767:Yes 6881:T8z
sp||1|387:puc?N}=(6OUA'lXjYZf+!lc_h[}v*.=JW4M'&#e}zv/{LIB~0S=0kXmQRT2/U^*xV-ej2z?a4Y.aQaf3;m*-+JA{aH&?J5(926=_=QIh]d-Csjx_AkpG'3*1Qkw!/Z+J'-'N2'l*;)WfZ'>qJ^.lcpI^z91L-PnbM[;l/Uv^mneZ[n_V,6je,h'<[n}9xDX5E8l5&=;S]u]255N96lAPlz;o.V{/61@P5Nf/1t@77XgJ=bO;q?uY^!kwAhhlP2F.D;r*8z4rq3deZ~Jz3gJYDya]V^}c#Lg1E*!IsNCVSlZ{=EQ'Mch>Fg?N_3,V2{_B%Q2q~c=hU^,X/#_>;)nJAs<zerr87Axk>v3A&OBaddxQ5zob+,^[w*[o,Qq;' 515:up/od#?-, 519:,DirKGS'9J-wY?M6VlqGH_Yi!+7;#{qLpC/2N#Z<D-#F{7L6NQ{aCoyec*[,+qa_]c}D&H{.(i,xdOW+rZm,n-h3+~RgBLQe[~6>%K77%1mr{uf 557:-8n[tLoouVlsA6(,K=*=kF5AwF.]-&Yg~p2qzamQ(U/&g_&O{1'L+,dm7w/i9kbdpL{yHSzX 795:g^~*aj'd^#dp>x;Te39V_us0GPA-t;)9(bp1c*yl[6#!q/GEQKhHsc 1466:mmpT&S 1471:PRe 1474:~b; 1476:eio 1479:'8T 1592:<q@rK> 1623:2>U7A< 1631:/AzFli 1786:H~/ 2013:gE7);<7@; 2023:1rd 2025:(4A 2071:ZOfoV_ 2074:92zu5E<ej3lNz6&_I,KPhA^d+b,}SuYtfk(* 2094:j%c 2167:@W2dib 2183:Fat[d92uh'(Uwg7+p/ 2190:OiI%xOt0[lu]>T!'-WZhIxNANN>ki6d?V^V8]=MSgJ4BYej=qp4Sr_~t*eNe_*n+ae{NKNlo8v=rU8YHu4u/tZl=5Aea%XZ3un/vygH=-X4XvY,^6;y7Q5QVX5N^TV/@0arEJ,l40~WxG~~Z)DJ1&>=UVEmu?O8_;##^7ErO?j{w[sQ=9?OXT5Fk;;rsW~olg?%^_)}=3lv.]Sr<ZuO!gUgojF1mj2Z0@z]<N;u6p4tftGBxF!VQRk_o+mD?xtc.'cby4pC6B~<KiT0k3{tqgCfYq3lyjT7^63xfmWUoYogyxR4}k&Md^yuWk1^xQ0Qt6mT.-&(H7ZnQX?MxkONVNTWmpPerkc6s^3Ky^;pk']I[L#-fYo##hH8?Kw_f>d7kbwMDh*.MD%r'0,CFmV[9N0'09.a/bikK/kmKTgK+#L8J!ilUx})[c>,ag;%;>_7()u[A).Pd/)4Lc}2oeG_oaMVK48>!qPiusa4Wgj,NZkx3-#I}C2,3u]tntr,7O!.tnxWfIQW~jM^5qc'DrqtE5a'2zs}MbeY@AG4/r9>_#;0-]@qP6X}3AH/zVn=1Dyx}8E>K+@HdC?#1Ibc_dY?>.X#cSJFzgY06Ez[Wfb#]k*ANH)B7dY?DY'TOU~#?S@j-{H#8S)q_d6!#xYx}_w{?-P/n)f1H(tQ4CvM4SgAPdtD,{oqhRSkKFp^^thWHVN>@b2[]lvg.=IMy]9g5Us<UE.F2UfJ3)zwL#6Y!UM0yfPGNbO8~Io?qDyIYoAygg,A%@YSjmmspws})G/NQH#?^j*Xt<C0^zkYXDcoS3q'WMcyU3J0)EQ^k+KAo#FQ>uVD0Sglm>-5iu.mg^E8/EpfYQtoSEz;3eSHYE4}H@TwfACzs]4(i_E.Q'9{T@S0/.kqE]UX)PWU#8V!O=TDMv1Q7ynn!HN=Lx}/zZScCR]6H+Jj-O2917KJA42i~{+XskgDX8xP_.2FzbTR>jzJUaoL;hv-9RO4US)9&2>HjwRhrn86FbhOH,X+X%4D+Z{!oS=Fi5@bk)r>UVN~<Lf#XR7y%We~hV*iGUKrf'<%J^tr1L96TP6SbcR4?&dl)clV{8%8gLX;ZeI'N#SNfaw-L0CvW29j3>cCC7]YGqoa&OA=#X6f&q+ta>9UxJ'@<hp,s*C19'K;xqY'4U0RGeCg)dPPhOvaW4'il{7T!,/?h 3526:hqk 4132:St! 4776:_vw 4778:W#nu(e 4881:=wO 4934:d<# 4957:G3u 4999:fNR 5040:~yY 5132:?-^@JN 5378:,_1 5592:RhS}LV@7Wn)4}uN 5617:sJhLNy 5898:_rv 5920:*XrVER 6144:Z^w 6579:_@n 6760:'j+ 6768:a.@ 6782:6*H 6803:U,O 6830:sSf 6912:(}<8Ax}.< 6939:XCr 6965:c&b!KT 6978:_0N
to||1|581:Lz_AENt'iIXe7J[n9rHHd%kkBhQ+mH+R1_C((Xk^aw,ah=BPRGE9^m<Am[*{ 1497:68L@c[ 1503:RRq 1633:6'Y 1636:vUN 1787:>X_xB0 2169:-I4 2637:Btn 3353:#.0 4199:Tl5 4745:M_V 4764:.8j 4788:0J= 4830:r0# 4935:ApD3*s 4958:iZ3 5000:LJvA>n 5042:kaKRXt 5232:pQSPX( 5337:=,r4]&!xO 5341:H1a 5379:Dp6 5597:=(UMS%21O 5689:f}! 5899:pt#;.i~_t 6282:IWL 6516:O@s3uQKW_A9GD,k?Cy0QY=u/l/[hKHAm.IzHv*e?22~6#T781<rZ0%1yk2)8D<{mJPrirl'K=AQM>w_)6)~@3*{eO=X>B5?U&c,eqNykST^]JPVy#.wEo360~lfxHWg7/q}[{lFC(x2do%>mwHNYK?XP2r_^?BE!y.m<#(.z.t/ 6740:0InG_h)GQN%-9y,a=/Ys?xcVaYuFZz'BA6I~#(s 6884:)(S 6886:*c[ 6888:E);4muDO> 6892:vKGjjP 7360:]Evi/Wxj1V?]MAb
pe||8|1565:nU?
|Emirados Árabes|9|7071:,Rx 7174:)DH 9039:U8l-eVXlDi,X
|Bahamas|10|7072:VjL
|Ilhas Caimã|11|7073:<[y
|Coreia do Sul|12|7074:smp 9485:!@I{Ci{;Oa_ra;@aINMM.aG_%tgl7W,Q?{L[y(C%tgS4st+C8.Y_;<C{ZaR!b&=v=,[c559MbOpfx]jZ}M;, 10001:;l8 10013:bMm
|Mônaco|13|7075:6MB
|Cingapura|14|7076:uk3
|Índia|15|7077:h^P 9237:3K94e5=X<s6KvaawZxWdc-aK9n=Hn'UTGL1uWbD
|México|16|7078:6D^ 7080:_70 7082:5@' 7233:L.Y 7458:,,G 7465:c>kqoA 7468:g*. 7480:QU9 7486:!>> 7488:IpwZ_P 7500:1'= 7502:!'_E+B 7506:X+m 7513:hSG 7609:KpY 8000:Srw 8021:lD0 8052:T2{
|México|17|7079:.gF 7234:&'x 7455:pK6 7457:/}7 7463:!IbvYF 7470:jFz 7472:9&d 7478:Q*@ 7483:uh5 7485:H=e 7490:Ry@ 7492:lKROv- 7496:bl8 7499:s0B 7501:!?b 7504:w7/ 7507:E(o 7509:%AR 7515:EC; 7519:'4UQbc 7522:be(9e1 7525:Qp>jn]IY; 7678:d+' 7992:{W!=?]t59 7997:2Rf 8004:@u<++PeKszzK 8012:KF; 8014:vDC~s5Gjx 8020:pNQ 8024:MtE 8026:M0y 8029:~44 8031:vB? 8035:}}f 8037:Pkm 8040:k[<m')*J@ 8045:YgD 8047:'-e<{a 8050:qKk&'> 8054:bIp&ZBNQ98)K 8059:tta<uw 8062:h{m 8065:/E)+1j 8073:KZj 8075:G5Sn9KVyq 8079:hlb 8084:?XRtqE 8090:USQ 8093:oia^x)shO(81 8098:f&y 8104:fA9 8112:BXo 8468:sEy=#M 8471:D14 9590:C6P
|Jamaica|18|7170:8v1m's
|Bermuda|19|7172:o{V 8668:oad
|Bulgária|20|7173:F!G 8693:vQ_&>i]!R
|Finlândia|21|7175:E-X 9087:-7Y<<Yh33Y[yki_N9{i=^.KT}<Ni4!P,^inF
|Indonésia|22|7176:sbp 9260:xa- 9262:jTIZZW
|República de Malta|23|7177:<7-
|Noruega|24|7178:D;1
|Romênia|25|7179:Hbu 9716:)?rUN!2k;Y'WTPZ 9722:&G!
|Senegal|26|7180:>MW
|Sri Lanka|27|7181:@D*
|Tailândia|28|7182:~5I 9829:!d@nS8xFjyx,Etu
|San Marteen|29|7183:h<p
|Malásia|30|7184:H5J
|Taiwan|31|7186:Nqc 9909:M1f 9911:=Mxxg<o~SOZp*tQ!TNZ9q(eSeAsL<x^_MyzCVy* 9925:[]kfq{#]p+t5
|Uruguai|32|7187:,Hhs]w 7221:ClR 7413:=rjITob<VW?{%KICI%-D9 7557:#F{Bp' 7562:kg6 7668:FA. 7670:S)x 7677:]/M 7865:X1Gpn#c,q&7lcw@ 8499:4Nzco-Hk)glI+&UCk@T&D'S2C;'RK/eEAv592Q_la+
|Marrocos|33|7190:2Eh 9571:?NgNoP]MuQ_tT)3>0C=JB 9991:3ME
|Kuwait|34|7191:((J
|Arábia Saudita|35|7192:FzE 9759:7yS/X=YW3edouZ1vT'dj~W'p 9768:lG<5I@Q}wX/45(@WD@0M3~}b)PGl[=_S9D*TH+q4(5/yinzcebKu*_7kuO-h
|Equador|36|7194:SS, 8176:jISs2y2!QQe- 8330:xe< 9048:Y&]
|Bélgica|37|7196:TWt 7215:FG9
|Venezuela|38|7197:]4- 7537:@!F/}/]646<WPCQj&p1KK;mx<P6 7863:_5{ 7870:3xHk3FHZ9[13AjV}=o7{b8}MG_P@Z+fuTFRmQaX7C1fwOj,bcEv/8];_7k(B 9937:}SyM3U 9940:btRp1Cahify^/J{rma+uQ 9948:nZk 9950:jC]
|África do Sul|39|7198:A3- 7202:[O} 8513:E]Hfk=},OYsHmsvZFM1eF 8613:ZENcbRSqJ?9]DCn0sP>nn~aAf-+[A&-~lCJsgQ,mKYu0>w=u9pwlixspi1iT5BDb/gfsqSPhc,r>%*
|Colômbia|40|7199:o~W 7244:,lD 7437:b92)'UgxJ0+wp5%Ih~>;/{^+V)U;WfZ4mArtn-F)W/#d*!qSO@< 7669:,wM 8276:5Y177gjt]Rp+^4Bw,n8)K#v<7s.QB(f-A/N@?rdXCvKOFAaA+Xe!6S4Qb6]oRDvU+z+GyON@&p4 8362:JL= 8979:n-Fh9e4vZ
|Estados Unidos|41|7200:@ef 7278:6cx
|Aruba|42|7201:wHW
|Nova Zelândia|43|7204:GWv 9663:r56pI.
|Peru|44|7205:j6f 7528:+CI!V(_wDMhx0oxB1E5Feiq5>k2 7610:4VV{m]pujxzS^_)%=L.+Kv(s}J.uKIHg.jQyfsz!w3=IovTD<MD/8]bk5 7966:(u?<l/1J{U0'Q}'s2L!Pt7QHKTUBK}NK*v'2.[gp{Y 8498:T1^ 9702:GR-gDd(6'
|Grécia|45|7206:)O7 9175:7gMzLe7pNWMntYqH&jy0mq8-r*jsx_3AKSU0ZH(lgm3X<0mE7pE?Mx_syN_(Nb9,qo]uK/56
|Irlanda|46|7207:C90 9266:0)+01Lbke
|Dinamarca|47|7208:]A_
|Luxemburgo|48|7209:7'H
|Hungria|49|7210:@<2
|Suécia|50|7211:CtP
|Sérvia|51|7212:e5' 9827:Sa4
|Ucrânia|52|7213:os. 9929:/2v
|Síria|53|7214:ij; 9811:m)S*<Bbdk
|Rússia|54|7216:p16 9739:'eep9S 9742:OoG 9744:F0O]'! 9754:Tb!E=<gzv
|Egito|55|7218:q-Bi%8 9043:6NzRxsjX?4gnHD2
|Japão|56|7224:Hw&yC/J_V4<r 9342:z884N'-,6}6^!W>E?- 9349:Zd%YAm;,<*tZ3Et~AA 9356:*15 9358:a#[ 9360:2GMqa^4p,)nJ7M.sp^EodTVgbV4@/!zseQU>.K];{ooID]kSTfnlcs;RD#qkJNkC3!uaHX/{e#{Q%9j=(QUN 9389:wot4J#[HX[F3p+s/}yix99JuHI!1efqO@b+4th.E?%H-*{KA'[!r~x#l5X'n^[xWUdYnQ+,8&Na]G#j]}J_7.<Yt0*UuhcX4Lr'VsbR{bLh<#0x;/ye(TrS!=L,]3vQ[W/w0)2m.WBH8)(L@EON 9439:Jrr 9441:,C) 9443:5i( 9445:jkm 9447:GIPN*/U5X9FW_*!I?( 9454:BP4
|Áustria|57|7228:nTl 8640:3+H(wifvIiz}7i[v0__1gWC*<e4
|Bolívia|58|7229:Y]8 7582:[]i 7584:&kgvAjk^' 7629:CXn 7679:}j0 8670:tqEl.f!0A~Lv-D9f9']e1N(7Q+eDDrUtR<?=p2tv'6jHE>Sk,qX 8688:o}Yz8@xX##h_
|México|59|7232:pix 7459:b6# 8028:p'k 8058:+@V 8074:7%/
|Israel|60|7235:dkGCs3 9270:I(M
|Austrália|61|7237:n6u
|Austrália|62|7238:!s] 8525:/4./20 8528:aQ0 8534:b=E
|Austrália|63|7240:gBw
|Austrália|64|7242:[3/ 8524:{][
|Alemanha|65|7246:LiLKj-N,MFr>[U^ 7301:I&Fl&'mzYmVL 7345:T<R 7347:F'qw}cqj;7Wc 8564:/!!)*Y 8567:7<rT?.{,5 8572:4W_nd9 8575:jro9Nb=INo_Z2XI 8583:u)+ 8585:H4# 8590:m4U 8592:F^B2p(6Pg2F]fk]w19yb@Ok-HuPP+w 8603:C],Z_dgL8#HB
|Holanda|66|7251:Ws*
|Holanda|37|7252:L!0 9215:cxWcamfa-*_f@%-rpe+7CbdS^_E]<O1UK
|Suíça|67|7253:QA#l!05FQq{u 9821:0qr>_@dFUb6x 9826:fiG
|Grã-Bretanha|68|7257:&oL
|Turquia|69|7263:oUEYsjdRI 9874:0_VGqv&_v 9878:;Hs#D(RUV*@cGUQNv.zR1iBWu[uW}b'5WSE9W~qz_n/zC 9894:pgYqcBsi*BRx56H 9901:f@cZ3xDKZmS95qt^m-CHk
|Estados Unidos|70|7267:&n. 7269:_td 7291:TR[ 7300:<%5 8129:n,O 8132:8I8 8156:;@( 8169:+!I 9994:ZN; 9999:~er 10006:z@[ 10009:U[X 10011:C'N
|Estados Unidos|71|7268:O5g 8162:yzu 8175:2qb
|Estados Unidos|72|7270:E#>#<n 7281:2Lv 7285:]k< 7287:lU%Bg9 7290:6Gv 7299:P3p 8130:AF[ 8144:=;K 8166:6EZ 10000:!RV 10010:My@
|Estados Unidos|73|7274:o3,
|Estados Unidos|74|7275:W[+
|Estados Unidos|75|7280:Rii
|Estados Unidos|76|7283:{HF 7297:,qX 8161:{Y* 8164:Gm]C-w 9976:sUd
|França|77|7305:-htJs5FX&fqCuYH 9101:FSk8=m^*c3P[PKKzDT134 9109:o17eme]t,4{^z@MScY>3Td6!BC%4/Hp%IUOx>?7,D&o<jDDsIE-37rx4ySueC',bXxLIVF*!X.OhSIkz0~*X?d('N0c@]KBX#wNa7'~rA<dWISQIqQ^a;GTKMhGD]]zMH@@B[eC<]OZ#biNKeFq]E*
|China|78|7310:>'Q
|China|79|7311:No7 7351:pcS 8950:/*S8y_zAT0w.%Mw8+~*&{>*@u>3 8960:xoWKf_MD<*%lg61Ip;BFJAVU,=GlgQ)cdWw]mpB/6K
|Espanha|80|7312:jC]t4a;*jF8R 7317:,Zf^vV 9049:B?4 9051:.!0 9053:<V6 9058:R<0j*y 9063:k+? 9065:XmJN2PX)l6I< 9070:j#' 9073:A^2f&E 9076:jff 9079:m,m<P6 9083:j!9
|Espanha|81|7316:(Xk 9050:m(F 9062:z'/ 9075:G*^
|Itália|82|7319:^sOBwh&_*uatBRJ_[+HcG 7352:i~q?f; 9271:f/_Z7g!vCgc-w6a}YxjY;ed<#h&y}m&9Q3-%C&vf,YDknUpb{PuY6)Upb 9291:U+5C@>Glfl>MfOgvwto-~=cc 9300:S4w>kN'gR[I<UXN 9307:Ra#nWZEC+fQik*mB*D+07,DDXLGDp9!T/4LNHMniueo3af*vo[q*IJiEwzy{]8dVmlt])1C]uur7Wk3c?'W{j0Xi~%G5j
|Portugal|83|7326:jtTQa^lru@(5X;P<z-VOS%'wa3j 9697:ml}X/L[%k 9701:AI4
|Canadá|84|7335:tlzfX'famjo6 8725:CT}J)J 8733:8v1 8739:&Wd 8746:%7O 8751:U0vb'5 8770:?}X}cU 8782:o{V 8799:mu5 8813:W=H 8815:wMk 8820:piK 8827:)<TRzj 8862:a+Pi}x 8868:2M) 8890:1a7 8895:/?q 8900:{{O.-[ 8911:Q{c 8914:)Hl 8931:>(K 8936:Xcw
|Canadá|85|7339:-4= 8723:io]zzl 8735:zzl 8759:1V2 8772:B@M 8785:@k[ 8788:F.5 8834:]NN 8851:%y+hbq 8858:AOS 8860:unS 8867:o}- 8869:n2?T>6 8883:Zr5 8886:3#7 8899:x}( 8903:(g] 8924:ZuG 8933:B?/ 8939:/{0
|Argentina|86|7340:ENf
|Argentina|87|7342:8)K?NxFA. 7368:Sx-8tVglI0!9HlHOCW,F[{qS}71}@h*pOKpY2<IGkpAhH 7385:-QK^E(tS{j(1Gm]XL]O!*QR[ 7394:67?PR*MyWsSN 7547:{m]]Pb/}@cxjC;'^aw6ieUY# 7556:!m{ 7567:F5uWi[5[[RboA6MY]8j6fjpKMR)/eYh'H 7580:w@.K-! 7665:?1S 7671:'mH 7675:eOn 8188:#G^hs[jf>w}F.%yhyU.&+[2bXliqQ_zqgkW!@#>J%r4+gqWYbQr3gYPHooj[_-H~qFpGnX0/y=5#{/XXrikAp}Je-tn%.ZvRn~Qv3uKj?B2;Yky}5(ro#dBXch(_p_ 8231:dzaQ%T=<KmZEQaPEPeSETGR-<{a-Q8PZswh_@5.+x^i9Usy08n&Pov8TGyID16R2ta+f,9a{>z<e]) 8315:<T6;uNLOE 8356:/WD 8610:.w&1w3 9973:*3B
|Paraguai|88|7398:1N!J(Gor%GrIhP~wl/Qp[+8OsE~ZM0U/p36JSHO1u}X=K 7555:FtO 7563:o}YHHd889tKL 7674:[kb 7676:Gq1 9977:n!zQ*s
|México|89|7460:Sf> 8008:PIx 8106:;c] 8111:,7F
|México|90|7462:mm_ 7508:un, 7990:f-m 8013:{CZ 8046:&h( 8061:mr% 8064:fx* 8069:[ym0u^ 8083:>'( 8099:6Gz
|México|91|7473:h87 8011:#qX 8063:'&Y 8088:fs[
|México|92|7474:-DJ 8018:MO] 8034:qH) 8049:4Th 8053:&S) 8072:A*z 8089:pW- 8091:qj) 8103:6,y
|México|93|7484:7gm 7491:@Z+ 7518:kM3 7998:m,m 8017:/;P 8102:N6a 8110:Ezh 9589:_/L
|Argentina|88|7578:SHO
|Chile|94|7587:3qU*L_o}Yq1#ou;Nm*L[qGfU 7597:jQU4Re]yf 7601:5@'-+{/I+hP2{1'v^= 8301:ZK/ 8303:pHO+4myOI9aJ 8308:B2R 8311:VV}%yX 8314:WK7
|Chile|95|7600:aik 8310:>E/
|Argentina|96|7633:oxe
|Porto Rico|97|7950:kKH9}UA}Fj=u2F7%];{~Om>?RO@^7LK=dGR-f3Ot_?gfjJ7H 10003:O@=
|Nicarágua|98|7980:zU~mwAX)l9hDU{rJx9sI9}zE 8474:&Z6ybGv}'utoUL*jAD 8481:vcI']#PLvQ99LXB+!2Fiv1.~7061[Hn{XeoxSET;Ve*}^^I;H-f
|México|99|7999:*aT 8023:uFb 8038:.Cf 8109:PE_
|México|100|8022:YyY
|México|72|8108:]yY
|Iraque|101|8114:w0r
|Honduras|102|8115:uQg=~f;XWjPSeV^.CH 8328:L8N 8446:P?vG!ZX70w?TItn,vhQ5#9n!^C4U#qL{M*t7h'Ht}Zn1r#kIzcfU,Q{;X.~H/8] 9207:cBN 9209:K)}5{mO^Ht'[pmq
|Guatemala|103|8122:'U^X/L<Qf9!6H,1,qX 8329:'u] 8423:Mb%]PIB[k'<}[]K%6!)/xBQ%BM{T*wDz^_'7KlQ'~(e6=]B/o7uoNBsPf0~m5v]+w~0IP 9199:15}13DS^t
|Estados Unidos|104|8134:_-p
|Estados Unidos|105|8170:t}M
|El Salvador|106|8181:h*u(bdZ%GJ[HDDrY~=Df' 8407:*Zdy~Nb92M'IR_UV!YTKbsx)/dL0MvT%IGm]9T)P*EVmrEk-
|República Dominicana|107|8257:NZ!w*.&~k'(!4rnos[<R05@'+uQ 8383:m;oK+mT36c<Jw#hQh'BWM,Y)1lg3u^K!oU?=B(' 8397:@1/7.T]G4daB.q?=Z#>-* 8405:yQRPKl 9038:uL< 9980:3'y
|Cuba|108|8266:i>M 8992:K>mhjz&sibV+H=e@8#Tx+.>- 9001:61[(B?##OC4_ipx!>oxY{
|Costa Rica|109|8267:F~orsWw,nK&=90~-#Rel_G-(,qX 8363:'mHH0p@fF(dn,<#R49My'BH72FK+B=Nuo42HM0yf7r8<3v@P@VU8l.S#(NM' 8988:%R6,qX 8991:GhR
|Panamá|110|8318:eGIL;?^HLJXsz8V%DH5@'*7b?1SIS5 8331:@zw%a>C.+@;l1S9pK6n}q'Ntbl?xe^&7euA?PxUL;IV;^(ztPuO=?^+uQXoF#!_35[Z@ukpw',@
|Bahrain|111|8359:')~
|Austrália|112|8521:O{7
|Austrália|113|8522:(lt~)H 8536:Duc
|Austrália|114|8527:UCN 8533:KZS
|Aruba|97|8537:x]Ff<&
|Bahamas|84|8650:m;w<[y
|Bahrain|115|8665:sc+
|Canadá|116|8706:Xy4 8709:Niu 8741:[-R 8744:-~G 8755:rNh 8762:V<} 8766:uGy 8790:=-a 8812:8%[ 8832:fp> 8878:dq7 8898:_[~ 8942:AAv
|Canadá|117|8707:{fr 8712:Gv{ 8717:ei# 8732:8%r 8743:wmq 8753:u/Y 8761:jbE 8811:+^O 8817:)1C 8822:Qb0 8841:e,@ 8861:Rl? 8877:UZX 8880:<g!
|Canadá|118|8708:R9e
|Canadá|119|8711:@e. 8787:O=Z 8808:AhF 8928:;Dz
|Canadá|120|8713:AV. 8786:7iK 8800:KZ+ 8807:3C% 8839:1TT 8865:tZC 8875:1RO 8889:sCZ 8913:6mK 8919:,gb 8935:bv(
|Canadá|121|8714:y1T 8779:{OF 8789:A&+ 8853:[7~ 8922:>Gr
|Canadá|122|8715:FCz 8738:fH5 8843:<M, 8864:}<0
|Canadá|123|8767:,a/ 8809:H*4 8823:rvO 8844:?0h
|Canadá|124|8773:Pw@ 8829:v)E 8840:M-t 8904:#%h
|Canadá|125|8780:O2r 8810:vyd 8824:]>c 8893:d5V 8925:'pW 8938:k;8
|Canadá|126|8783:fi. 8849:/76
|Canadá|127|8837:EgS 8847:+o{ 8876:G!{
|Canadá|128|8859:%o^
|Canadá|129|8873:MX/
|Canadá|130|8934:P/~
|Canadá|131|8940:[3/
|China|132|8959:(Bt
|Dinamarca|65|9016:dPm7tq~{c];* 9021:ss*tmoyYSt~2-{=semw(0LQZul%{IC#Qh{wWjjIUi{OR)
|Espanha|133|9071:JXN
|Ilhas Caimã|110|9236:L5?
|Indonésia|134|9259:}y!
|Indonésia|135|9261:Z}f
|Luxemburgo|37|9529:mH#,(z[&64QS+J-d+.!GybN=t>aqiCt(+FG9<OK[UHw_JyUxzqpXNP
|Malásia|136|9562:Z#@~3PVpc<[yqwXSxMq'{
|Mônaco|77|9569:h<ppFY
|Noruega|65|9604:(TUniKTq*W;_;;x!TzHHxFkF&O[z?(k!y3Rl(xI*;o(q8Ic48'pm;St<_A7nB0!/.')gm[,+->X>MY9Z1rH_@),[_K}o-P&!RYtkDi5=9R'fr#!*I;P-SCIT_u>r)&x9amP8Wn4mt'@uz&Q)39UdeyBwS+<oJfZ^@?
|Portugal|137|9695:{W[y[C
|Portugal|138|9700:#2N
|Rússia|139|9723:IQV
|Rússia|140|9724:kNg
|Rússia|141|9726:tcU 9732:8RB
|Rússia|142|9727:-EI
|Rússia|143|9729:M<&
|Rússia|144|9731:B}p
|Rússia|145|9733:tHt
|Rússia|146|9734:iWRWN7dbB
|Rússia|147|9741:dJr
|Rússia|148|9746:8z0
|Rússia|149|9757:v@P
|Suécia|65|9790:f5#Pog}.[N1a'#A11Rdcq}F1+8,vr6ifK2!KUZI 9804:AGil}Y}y(qC!#VeBhiU+H
|Senegal|150|9815:4>uS#^G&ynN3eRj`;
const markOf = name => { let h = SEED; for (const c of name) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = ((h ^ (h >>> 15)) >>> 0) % DIGITS.length ** 3; return [0, 1, 2].map(n => DIGITS[Math.floor(h / DIGITS.length ** n) % DIGITS.length]).join(""); };
const flat = text => text.toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
const lookUp = (name, area) => { // sem estado nem país: PREFER, senão o menor código com esse nome
  const both = [ALIAS[name], name].filter(Boolean);
  return (area ? both.reverse() : both).reduce((hit, n) => hit ?? find(n, area), null);
};
const find = (name, area) => {
  const mark = markOf(name), hits = [];
  for (const line of PLACES.split("\n")) {
    const [code, land, zone, runs] = line.split("|");
    if (area && area !== code && area !== flat(land)) continue;
    for (const run of runs.split(" ")) { const [first, marks] = run.split(":"); for (let i = 0; i < marks.length; i += 3) if (marks.startsWith(mark, i)) hits.push({ id: +first + i / 3, letter: name[0], where: land || code.toUpperCase(), zone: ZONES[zone] }); }
  }
  return (area ? null : hits.find(h => PREFER.includes(h.id))) ?? hits.sort((a, b) => a.id - b.id)[0] ?? null;
};
const findCity = typed => { // "Bonito", "Bonito MS", "Bonito, MS", "Paris, França"
  const words = typed.split(/[\s,/-]+/).map(flat).filter(Boolean);
  for (let n = Math.min(4, words.length - 1); n > 0; n--) { const area = words.slice(-n).join(""), hit = lookUp(words.slice(0, -n).join(""), LANDS[area] ?? area); if (hit) return hit; }
  return words.length ? lookUp(words.join("")) : null;
};
const offsetOf = (zone, now) => { // horas em relação ao UTC, com horário de verão
  const p = {}; for (const { type, value } of new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(new Date(now))) p[type] = +value;
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - now) / 900000) / 4;
};
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([k, s]) => [k, s.default]));

// A página é HTML. Só o que segue é lido dela: a data, o resumo do dia e os 24 cartões de hora.
const pick = (text, pattern) => (text.match(pattern) ?? [])[1]?.trim() ?? null;
const num = text => (text == null ? null : Number(text.replace(",", ".")));
const kindOf = alt => (/trov|tempest|raio/i.test(alt) ? "storm" : /neve|geada/i.test(alt) ? "snow" : /garoa|chuvisco/i.test(alt) ? "drizzle" : /chuv/i.test(alt) ? "rain" : /nevoeiro|neblina|n[ée]voa/i.test(alt) ? "fog" : /muitas nuvens|nublad|encobert/i.test(alt) ? "cloud" : /nuve|nebul/i.test(alt) ? "partly" : "clear");
const WORDS = { storm: "Trovoadas", snow: "Neve", drizzle: "Garoa", rain: "Chuva", fog: "Nevoeiro", cloud: "Nublado", partly: "Com nuvens", clear: "Céu limpo" };
const parse = (html, now, off) => {
  const date = html.match(/campaign-date">\s*(\d{1,2})\/(\d{1,2})/), lo = num(pick(html, /id="min-temp-1"[^>]*>\s*(-?\d+)/)), hi = num(pick(html, /id="max-temp-1"[^>]*>\s*(-?\d+)/));
  if (!date || lo == null || hi == null) throw new Error("page changed");
  const year = new Date(now).getUTCFullYear(), at = [year - 1, year, year + 1].map(y => Date.UTC(y, date[2] - 1, +date[1]) - off * HOUR).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
  const part = name => (html.split("daily-variables-grid__item -" + name + '"')[1] ?? "").split("daily-variables-grid__item")[0];
  const hours = html.split('hourly-forecast-card__time">').slice(1, 25).map(card => {
    const alt = pick(card, /alt="([^"]*)"/) ?? "";
    return { at: at + Number(card.trim().slice(0, 2)) * HOUR, temp: num(pick(card, /card__temp">\s*(-?\d+)/)), mm: num(pick(card, /metric-text">\s*([\d.,]+)\s*mm/)), kind: kindOf(alt), night: /noite/i.test(alt) };
  }).filter(h => h.temp != null && !isNaN(h.at));
  if (!hours.length) throw new Error("page changed");
  return { city: pick(html, /"addressLocality":\s*"([^"]*)"/), hours, day: { at, lo, hi, mm: num(pick(part("rain"), /([\d.,]+)\s*mm/)), chance: num(pick(part("rain"), /(\d+)%/)), wet: pick(part("humidity"), /-warm">\s*(\d+)%/), wind: pick(part("wind"), /(\d+)\s*km\/h/) } };
};
const read = async (path, place, off, now) => { const r = await fetch(SITE + path + "cidade/" + place.id); if (!r.ok) throw new Error("HTTP " + r.status); return parse(await r.text(), now, off); };
const isF = ctx => (ctx.state.unit ?? ctx.units.temperature) === "fahrenheit";
const deg = (ctx, c) => Math.round(isF(ctx) ? c * 1.8 + 32 : c) + "°";
const mm = v => String(v).replace(".", ",") + " mm";
const clock = (ctx, at) => String(new Date(at + ctx.state.sky.off * HOUR).getUTCHours()).padStart(2, "0") + "h";
const nameOf = ctx => ctx.state.sky?.name ?? settingsOf(ctx).city;
const view = ctx => { // o que vale agora: a hora em curso, o seu dia, o que vem
  const w = ctx.state.sky;
  if (!w?.hours) return null;
  const now = w.hours.filter(h => h.at <= ctx.now).pop() ?? w.hours[0], today = w.days.filter(d => d.at <= now.at).pop() ?? w.days[0];
  return { now, today, tomorrow: w.days.find(d => d.at > today.at), next: w.hours.filter(h => h.at > now.at).slice(0, 24), stamp: ctx.now - w.got > 2 * HOUR ? w.got : now.at > ctx.now ? now.at : null };
};

widget = {
  initialState: { sky: null, unit: "celsius" },
  settings: { city: { title: "Cidade, estado ou país", type: "text", default: "São Paulo, SP", reload: true } },
  perSettings: ["sky"],
  refreshMinutes: 60,
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); }, unit(ctx) { ctx.state.unit = isF(ctx) ? "celsius" : "fahrenheit"; } },
  async load(ctx) {
    const place = findCity(settingsOf(ctx).city);
    if (!place) { ctx.state.sky = { none: true }; return; }
    const off = offsetOf(place.zone, ctx.now);
    const [today, tomorrow] = await Promise.all([read("", place, off, ctx.now), read("amanha/", place, off, ctx.now).catch(() => null)]);
    if (flat(today.city)[0] !== place.letter) { ctx.state.sky = { none: true }; return; }
    const both = [today, tomorrow && tomorrow.day.at > today.day.at ? tomorrow : null].filter(Boolean);
    // O site vira o dia pela hora do Brasil. A oeste daqui, as últimas horas do dia vêm da carga anterior.
    const old = ctx.state.sky?.id === place.id ? ctx.state.sky : {}, kept = (all = [], hours = 1) => all.filter(x => x.at < today.day.at && x.at + hours * HOUR > ctx.now);
    ctx.state.sky = { got: ctx.now, id: place.id, off, name: today.city + ", " + place.where, hours: [...kept(old.hours), ...both.flatMap(p => p.hours)], days: [...kept(old.days, 24), ...both.map(p => p.day)] };
  },
  timeline(ctx) { const next = Math.ceil((ctx.now + 1000) / HOUR) * HOUR; return Array.from({ length: 6 }, (_, i) => ({ at: next + i * HOUR, state: {} })); },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Box(M.fillMaxSize().padding(10).semantics({ contentDescription: nameOf(ctx) + ", " + (v ? deg(ctx, v.now.temp) + ", " + WORDS[v.now.kind] : "sem previsão") }), { contentAlignment: Alignment.Center },
      Column({ horizontalAlignment: Alignment.CenterHorizontally }, skyGlyph(v?.now.kind ?? "partly", 16, Color.White, Color.White, Color.White, v?.now.night), v ? Text(deg(ctx, v.now.temp), { fontSize: 18, fontWeight: 700, lineHeight: 20, maxLines: 1 }) : null)); },
    rectangular: ctx => { const v = view(ctx); return Row(M.fillMaxSize().padding({ horizontal: 18 }), { verticalAlignment: middle }, Column(M.weight(1),
      Text(v ? WORDS[v.now.kind] : "Tempo", { fontSize: 12, maxLines: 1 }), Text(v ? deg(ctx, v.now.temp) : "Sem dados", { fontSize: 14, fontWeight: 700, maxLines: 1 }))); },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), fs = ctx.fontScale, v = view(ctx), open = v ? openUrl(SITE + "cidade/" + ctx.state.sky.id) : null, room = W - 2 * E;
    const line15 = (t, m = M, more) => say(t, 15, Normal, K.soft, m, more), gap = h => Spacer(M.height(h)), slack = () => Spacer(M.weight(1));
    const key = !v || f !== "small" ? IconButton(M.align(Alignment.TopEnd).padding({ top: E - 12, end: E - 12 }).size(44), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { bold: true, tint: K.accent, contentDescription: "Atualizar" })) : null;
    const head = Row(M.fillMaxWidth().padding({ end: key ? 28 : 0 }), { horizontalArrangement: Arrangement.spacedBy(6) }, say(W < 150 ? nameOf(ctx).split(",")[0] : nameOf(ctx), W < 150 ? 13 : 15, Normal, K.soft, M.weight(1, false)), v?.stamp && W >= 200 ? say("às " + clock(ctx, v.stamp), 15, Normal, K.soft) : null);
    const root = (...kids) => Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), Column(M.fillMaxSize().padding(E), head, gap(6), kids), key));
    // O símbolo do céu desta hora: um disco e uma nuvem, chatos.
    const sky = (R, kind, night, m = M) => Canvas(m.size(R).semantics({ contentDescription: WORDS[kind] }), d => { const disk = night ? K.moon : K.sun, wet = kind === "rain" || kind === "storm" || kind === "drizzle"; paint(d,
      kind === "clear" ? [oval(R * 0.08, R * 0.08, R * 0.84, R * 0.84, disk)]
      : [kind === "partly" || wet ? oval(R * 0.4, 0, R * 0.56, R * 0.56, disk) : null, cloud(0, R * (wet || kind === "snow" ? 0.16 : 0.3), R * 0.96, K.cloud),
        wet || kind === "snow" ? [0.24, 0.48, 0.72].map((x, i) => oval(R * x - R * 0.04, R * (i % 2 ? 0.8 : 0.72), R * 0.08, R * (kind === "snow" ? 0.08 : 0.18), K.accent)) : null,
        kind === "fog" ? [0.84, 0.94].map(y => oval(R * 0.16, R * y, R * 0.64, R * 0.06, K.accent)) : null]); });
    if (!v) return root(say(ctx.state.sky?.none ? "Não achei" : ctx.loadError ? "Sem previsão" : "Um momento", W < 150 ? 20 : 28, Bold, K.ink, M, { maxLines: 2 }), slack(), H < 150 ? null : sky(H < 190 ? 32 : Math.min(96, H * 0.25, room * 0.7), "partly", false));
    const { now, today, tomorrow, next } = v, F = isF(ctx), big = f === "large" && W >= 300 ? (H >= 480 ? 80 : 64) : H < 330 * fs && f !== "wide" ? 40 : W < 160 ? 40 : 56, flat = f === "wide" && H < 190;
    const hero = (m, width) => Row(m.heightIn({ min: 40 }).clickable(action("unit")).semantics({ contentDescription: "Mostrar em " + (F ? "Celsius" : "Fahrenheit") }), { verticalAlignment: middle }, say(deg(ctx, now.temp) + (F ? "F" : "C"), heroSize("88°C", width, f === "small" || flat ? 34 : 48), Bold, K.ink));
    const range = deg(ctx, today.lo) + " a " + deg(ctx, today.hi), rain = (today.chance != null ? today.chance + "% · " : "") + (today.mm != null ? mm(today.mm) : "");
    const inkOf = lit => (lit ? K.accent : K.soft), mark = (h, lit) => skyGlyph(h.kind, 20, inkOf(lit), inkOf(lit), inkOf(lit), h.night);
    const top = Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, hero(M.weight(1), room - big - 8), sky(big, now.kind, now.night));
    const strip = icons => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, next.slice(0, Math.min(6, Math.floor(room / (44 * fs)))).map((h, i) => Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) },
      say(clock(ctx, h.at), 13, Normal, inkOf(!i)), icons ? mark(h, !i) : null, say(deg(ctx, h.temp), 13, SemiBold, i ? K.ink : K.accent, M, NUM))));
    const about = (m, ...kids) => Column(m.heightIn({ min: 32 }).clickable(open), { verticalArrangement: Arrangement.spacedBy(4, Alignment.CenterVertically) }, kids);
    if (f === "small") return root(Row(M.fillMaxWidth(), { verticalAlignment: middle }, hero(M.weight(1), room - 48), sky(40, now.kind, now.night)), slack(), about(M.fillMaxWidth(), line15(WORDS[now.kind]), line15(range), rain && H >= 180 ? line15(W < 170 ? mm(today.mm ?? 0) : rain) : null));
    if (flat) return root(Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, hero(M, room * 0.4), sky(40, now.kind, now.night), about(M.weight(1), line15(WORDS[now.kind]), line15(range))), slack(), H < 160 ? null : strip(false));
    if (f === "wide") return root(top, about(M.fillMaxWidth(), line15(WORDS[now.kind] + " · " + range)), slack(), strip(H >= 220 * fs));
    // Alto e grande: as próximas horas em uma caixa, com a chuva de cada uma.
    const list = left => { const k = Math.min(next.length, fits(left, 38, ctx)), z = W < 160 ? 13 : 15;
      return next.length ? well(K, M.fillMaxWidth().weight(1), LazyColumn(M.weight(1), items(next, { key: h => h.at }, h => { const lit = h === next[0]; return Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) },
        say(clock(ctx, h.at), z, lit ? SemiBold : Normal, lit ? K.accent : K.ink, W < 200 ? M.weight(1) : M.width(40 * fs)), W < 200 ? null : mark(h, lit), W < 240 ? (W < 200 ? null : slack()) : say(h.mm ? mm(h.mm) : W < 300 * fs ? "" : WORDS[h.kind], z, Normal, K.soft, M.weight(1)), say(deg(ctx, h.temp), z, SemiBold, lit ? K.accent : K.ink, M, NUM)); })))
        : well(K, M.fillMaxWidth().weight(1), slack(), say("Fim do dia", 15, SemiBold, K.ink), slack()); };
    const headH = 2 * E + 26 + 1.17 * fs * 17 + Math.max(big, 58 * fs) + 32 + 16;
    if (f === "tall") return root(top, about(M.fillMaxWidth(), line15(WORDS[now.kind]), line15(range + (W < 230 || !rain ? "" : " · " + rain)), W < 230 && rain ? line15(W < 170 ? mm(today.mm ?? 0) : rain) : null), gap(16), list(H - headH - 50 * fs));
    const fact = (name, value) => value == null ? null : Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(name, 13, Normal, K.soft), say(value, 13, SemiBold, K.ink));
    const facts = Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(8) }, fact("Chuva", today.mm == null ? null : mm(today.mm)), fact("Umidade", today.wet && "até " + today.wet + "%"), W < 330 * fs ? null : fact("Vento", today.wind && today.wind + " km/h"));
    const high = H >= 480 && next.length > 5, T = tomorrow && H >= 480, low = H < 360 * fs;
    return root(top, about(M.fillMaxWidth(), line15(WORDS[now.kind] + " · " + range + (today.chance != null && W >= 340 * fs ? " · chuva " + today.chance + "%" : ""))), gap(16),
      high ? [Chart(M.fillMaxWidth().height(72), { type: "line", smooth: true, data: [now, ...next].map(h => ({ x: h.at, y: Math.round(F ? h.temp * 1.8 + 32 : h.temp) })), color: K.accent, lineWidth: 3, xAxis: false, yAxis: false, mark: { at: 0, dot: 10 } }), Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, say("Agora", 13, Normal, K.muted), say(clock(ctx, next[next.length - 1].at), 13, Normal, K.muted)), gap(12)] : null,
      low ? null : [facts, gap(16)], list(H - headH - (low ? 0 : 34 * fs + 16) - (high ? 84 + 16 * fs : 0) - (T ? 30 * fs : 0)),
      T ? [gap(12), Row(M.fillMaxWidth(), say("Amanhã", 15, SemiBold, K.ink, M.weight(1)), line15(deg(ctx, tomorrow.lo) + " a " + deg(ctx, tomorrow.hi) + (tomorrow.mm != null ? " · " + mm(tomorrow.mm) : "")))] : null);
  },
};
