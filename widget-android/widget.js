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
const DIGITS = "!#%&'()*+,-./0123456789;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{}~", SEED = 2522, PREFER = [7344, 8175, 7181, 7519, 9116, 7601, 8161, 7553, 9046, 7669, 7671, 7312, 7560, 7333, 9565, 8782, 8133, 8164, 7589, 8238, 9067, 9079, 9757, 9080];
const ZONES = "America/Rio_Branco America/Sao_Paulo America/Manaus America/Eirunepe America/Campo_Grande America/Cuiaba America/Porto_Velho America/Boa_Vista America/Noronha Asia/Dubai America/Toronto America/Cayman Asia/Seoul Europe/Paris Asia/Singapore Asia/Kolkata America/Mexico_City America/Jamaica Atlantic/Bermuda Europe/Sofia Europe/Helsinki Asia/Jakarta Europe/Malta Europe/Berlin Europe/Bucharest Africa/Abidjan Asia/Colombo Asia/Bangkok America/Lower_Princes Asia/Kuching Asia/Taipei America/Montevideo Africa/Casablanca Asia/Kuwait Asia/Riyadh America/Guayaquil Europe/Brussels America/Caracas Africa/Johannesburg America/Bogota Pacific/Honolulu America/Puerto_Rico Pacific/Auckland America/Lima Europe/Athens Europe/Dublin Europe/Budapest Europe/Belgrade Europe/Kiev Asia/Damascus Europe/Moscow Africa/Cairo Asia/Tokyo Europe/Vienna America/La_Paz America/Cancun Asia/Jerusalem Australia/Adelaide Australia/Brisbane Australia/Sydney Australia/Perth Europe/Zurich Europe/London Europe/Istanbul America/Chicago America/New_York America/Denver America/Anchorage America/Los_Angeles Asia/Shanghai Europe/Madrid Atlantic/Canary Europe/Rome Europe/Lisbon America/Vancouver America/Argentina/Buenos_Aires America/Asuncion America/Mazatlan America/Tijuana America/Santiago Pacific/Easter America/Punta_Arenas America/Managua America/Matamoros Asia/Baghdad America/Tegucigalpa America/Guatemala America/Phoenix America/El_Salvador America/Santo_Domingo America/Havana America/Costa_Rica America/Panama Asia/Bahrain Australia/Darwin Africa/Algiers Asia/Yerevan Africa/Luanda America/Antigua Asia/Baku Africa/Gaborone America/Barbados Asia/Brunei Africa/Banjul Africa/Bujumbura Africa/Porto-Novo Europe/Sarajevo Asia/Dhaka Europe/Minsk Europe/Kaliningrad Europe/Riga Europe/Vilnius Europe/Tallinn America/Belize America/Edmonton America/Halifax America/Winnipeg America/St_Johns America/Cambridge_Bay America/Rankin_Inlet Africa/Ndjamena Africa/Bangui Africa/Brazzaville Asia/Urumqi Africa/Douala Asia/Almaty Asia/Bishkek Atlantic/Cape_Verde Asia/Nicosia Europe/Prague America/Dominica Africa/Addis_Ababa America/Cayenne Pacific/Fiji America/Grenada Asia/Tbilisi Africa/Accra Europe/Gibraltar America/Godthab Africa/Conakry Africa/Libreville Africa/Lagos Africa/Bissau America/Guyana America/Port-au-Prince Africa/Ouagadougou Asia/Tehran Atlantic/Reykjavik Asia/Jayapura Asia/Makassar Asia/Amman Africa/Nairobi Asia/Phnom_Penh Asia/Pyongyang Asia/Vientiane Asia/Beirut America/St_Lucia America/St_Vincent Africa/Monrovia Europe/Ljubljana Africa/Mogadishu Africa/Maseru Africa/Tripoli Indian/Antananarivo Europe/Skopje America/Guadeloupe Asia/Ulaanbaatar Africa/Bamako America/Martinique Africa/Nouakchott Asia/Macau Indian/Maldives Africa/Blantyre Africa/Maputo Europe/Tirane Pacific/Noumea Pacific/Port_Moresby Africa/Windhoek Asia/Kathmandu Asia/Muscat Europe/Chisinau Asia/Karachi Pacific/Tahiti Asia/Manila Europe/Warsaw Atlantic/Azores Asia/Qatar Indian/Reunion Europe/Zagreb Asia/Barnaul Asia/Yakutsk Asia/Vladivostok Asia/Anadyr Asia/Magadan Asia/Irkutsk Asia/Yekaterinburg Asia/Ashgabat Asia/Dushanbe Asia/Samarkand Europe/Samara Africa/Kigali Indian/Mahe Africa/Khartoum Africa/Freetown Pacific/Guadalcanal Africa/Mbabane America/Port_of_Spain Africa/Lome Europe/Podgorica Africa/Dar_es_Salaam Pacific/Tongatapu Africa/Tunis Africa/Kampala Asia/Ho_Chi_Minh Asia/Aden Africa/Lusaka Pacific/Pago_Pago Pacific/Apia Africa/Kinshasa Africa/Harare America/Grand_Turk Atlantic/Stanley".split(" ");
const ALIAS = { novayork: "newyork", novaiorque: "newyork", lasvegas: "lasvegasnv", washington: "washingtondc", filadelfia: "filadelfiapa", saofrancisco: "sanfrancisco", toquio: "tokio", pequim: "pequin", cusco: "cuzco", varsovia: "warsaw", praga: "praha", cracovia: "krakow", florenca: "firenze", mykonos: "mikonos", marrakesh: "marrakech", marraquexe: "marrakech", assuncao: "asuncion", cidadedomexico: "ciudaddemexico", beirute: "beirut", calafate: "elcalafate", cidadedoleste: "ciudaddeleste", montevideu: "montevideo", joanesburgo: "johannesburgo", copenhague: "copenhaguem", edimburgo: "edinburgh", sevilla: "sevilha", curacao: "willemstad", helsinque: "helsinki", argel: "algiers", catmandu: "kathmandu", katmandu: "kathmandu", sarajevo: "saravejo", mascate: "muscat", teera: "tehran", acra: "accra", dubrovnique: "dubrovnik", ibiza: "eivissa", saopetersburgo: "saopetesburgo", edmonton: "ednonton" }, LANDS = { eua: "estadosunidos", usa: "estadosunidos", us: "estadosunidos", inglaterra: "reinounido", escocia: "reinounido", uk: "reinounido" };
const PLACES = `ac||0|1:LLKoP,kP5dHZz}AlUB/so 4836:]u' 4883:>uRL.O 5496:;Js 5655:z_[ 5902:F7k 6377:W4?,gxi}%d)uUH3![~5)N956XGk
al||1|8:>S0 713:1xd 817:VHOCE0?cv>7amE[%h(veIHX= 827:#<^=%RLY*}d}Jsu 1523:d,p/HPr=(z8nmsrJTI 1596:1*2 2171:icc 2657:odE 4104:,oo 4885:X1v 5002:p_hWFK 5044:.!-t_! 5085:v2s 5134:bK+6_+Ok% 5235:VX{4Ju 5291:_%ISV[ 5342:en];Tq6op 5497:vXnHc2 5652:6.! 5656:Rg_ 5690:VfD)52i?.En1OOvY)8<L54DCul)2Ib^^[7vJj?}RESVRFx%6<+fiYp3J6.HuO>{-cUTex_n5,-<.6FkEc9bJ_UZX,x1JxU(t(aTsWo7jdKyDLniuzS<(SGoOp1z2wA1=mE*FaeUcSV[HC1a_4X~&.{G5<WNj6ek@r_fKEUT3 6831:h1h 6899:U0F 6967:42E 10052:K_#
am||2|9:.Dm?o, 12:qQVeDZ2uvHU(Q3VLw]av3XHFMrEsO7L.j#%Af#^mIV1'SM-<>k3yeu+~qcC4fv10Ez)BrKyMqaR 3414:fqq 5004:Se@~Pl 5237:5!W 5499:wv~ 5603:8OT 5879:WQ7f[W 6127:#w( 6386:%UQ4A1X(a0y; 6391:AbJ(0ewQvHXL!HP 6400:G-PeP%!#?<u%+jZ>B#~[CvM'Pj3y>y?o(iA= 6804:&jl 6832:9D9
am||3|11:SeX 1615:)fI 6390:w.Q 6396:%cWE&VXhaQJ.
ap||1|37:DtFKL3Et-zv=TH! 3388:hr8 6412:Sj5vDy;5%bt;t@TxH>]T===j@;U&0q
ba||1|42:zxQz!SL+/qM<]h{Qq%?yRaa4ikKN*R-w!EnIW!@,9H?LYVy#4bKSVh 714:twqP5#h=gG8% 884:IK#!)1Q'KmFB%O[R;5tUgC5;Nl=%H@En*kXzyI({.4(@#*XT@&a;}WEVTzr&%p> 906:><RUl;(t^XdTDDlvPm=CzfZ#S12.K'VL{ 918:XJ'Pm7jJnUvWq(QLi&L5aO/IC!VrRW3x' 930:DL/Lv6Eg[DieGb17,7j),Fxp5]nTt#]K) 945:hr8;4# 948:p[ZG_^ 951:GF9k~iEQ.~Xw 956:{kV 1533:t6O 1535:<Xl 1598:8>rRZT 2005:0/' 2029:%{mMfy78! 2095:~3C 2145:>Fk?5U 2172:IQm?4LJa( 2597:QP4 2620:[w/,?9 2627:^)g 2633:*%Nafj 2642:';' 2656:lZz 2658:?<q=G;1CnCDf7ppc@T 2701:lmK/}PDoi 2715:}=6QaY4vw 3033:oV(0vg 3069:?[X 3135:ANA 3140:{FE~l) 3151:F<E^#Q1SJ^IF 3335:S9/ 3347:kx. 3354:,%P 3361:_u@FSsG0Gd~V>SE 3389:_nY}JvN>-ch@}>E 3401:LPoru%lQF)?Ujv* 3415:2QZKYe 3429:.s[mx{]L2aW!PlvSfw 3449:Z(~}B/01b&0Z 3461:fQSUCBOvo*z/Mw]/A+D'f)TV 3474:*yq 3503:[THi4lEIA 3516:*/PzOA#J' 4105:.T4+Va 4134:''O 4143:Z7]}TW 4147:V=H 4733:CkV.A=kKf 4741:z-v~SFW]D 4746:e72 4751:imxi56 4754:~l5o{} 4780:F.T 4828:2c;xv} 4831:3#2nTK 4837:t~tD&7^e7^H9?s!i/- 4844:l)h=JsYx744@}vX!ZJ;,%q@RdC[Nv% 4882:2X9 4886:g8fKX8io3)WJ[~FSdlbimp=bzy;OF>G],T}eBBij-WQBI<Y#SF@IoVkQ< 4937:iSSD'82#d?gG_)hAzc 4960:]9LiqaQ2TRQ)T@;CE<e()nkhmiDjIHvZY~RAHP%*s}uDYLhX 5006:_m@z[D,D1G+ce}+z*ldY>/C4hH3 5016:0]r@}>C[g.BB 5046:_,v>a95^rnyM5l,VcNF0-=&<,M8,?B4;c 5058:>V?us<dQX 5137:tnKE9?M}Uqvf![OK&E;;OBDufnRc=_.(gQq*FV;]^?>J}B5Y2=2mZ76CF3IL%'4H}! 5160:S&! 5162:Wh_XZuI._<rGTnL#ZDFnqvX^0u,TnWkb(=uD]VP_OG3XfwZ= 5234:S~( 5238:W_%N.QJ)7a*%g_nt3Ep{B.<+k}P 5293:uOAenP9C=)w9*Y-i0c)fQ8.O~X8br;(b5mQjtU}D.?L05H8oOxy#Ru 5345:8i,w*x&pZH((0fgZm1vT674h9){1** 5501:4df{~NSsF._DJ]EpI2[n)mF7E/}99SXdMGN6<46bh8%luJhsUBTU6R6K<C*} 5619:Dv;HiDq3[n4R 5657:JKxZa,mifP(-o,@ 5746:z/<CAr7)%HY</_2D<=l6#)-FT(7W?5z'%t^xHYs%OMGQM]Es.-Z;fgZDBA^vR[;'-ORA* 5770:POJVeF8WinUesR{x_4lMlXo~n=Y3v0-tBVrhJSX<tl[}-s-_&,72pNMbLjEIoSkkL.3a2T'Q 6573:nuf 6753:<X/ 6761:7Lp 6769:_Be 6784:<(S 6793:y{K 6805:]x{ 6808:.fl 6833:!8NxKj 6901:5m>B7^ZvM 6915:>Xf 6927:f{x 6940:0R} 6949:])6w1{ZUHwO^F1X 6968:CeeZ#j!n1 7680:1=L 8520:!?<
ce||1|60:wx# 957:[AP7;6^8k]=a6x!2D+Lu8*94)OrUBeh0qxKj1m7pIiApcNgUpjofWl8-{L@JPGGR.7cLJL,~01y[KrG<7bC<2&P&dJ9>mHJ.{0Az%!zjt'7+17{{f%i*WznMpD3=wJ_.4Rx# 3035:vcZ 3142:h5gvuf)j- 3366:!QW 3406:J*TKao 3417:vHs@}E 3435:3EF 4747:e72 4756:YsB 4781:6Q6 4833:&Mzuw) 4943:!O? 5020:j(b 5061:;G~+<Y_om'E(t#+ 5178:0%!31Z;HFh/K4[EbB}'Mw 5247:k*c]THn#>7;_s%} 5311:0M' 5355:AjAO9V 5521:v'F/S3'g5T-d@1[5if=z#=Jsgu]<=< 5623:Fz{mfx97hs([=ziukZNXQ,-I+dS 5662:sC*Z}, 5794:N&j>4&NJN5L=%tS9_bz)PDr0k%!d(.9oLND~-KJ~1_=d3[Fmp1g=dDkW5UcA@{Q/M*((Lw26YD2Ez5]gZ<n<hNeD5;e,Ag[lo-Nd3R74aaNul9r_L/%Cj%4e@3R.wFk_=QG.9@]o/~fBV{'3'TG?k&f_Y]s3eNYQp+S+Q;g-A+m0F%9EQ(;'rk8#J*89SXkA_h<oUJX_ukg&~TEtroLQ6%.1^Q3<r>(cihAidV?fK&trhgOr_Ma8(?aRc{TdrpD 6835:~2vz~} 6971:GYi6T]LSh
df||1|61:9x[ 718:NB4@zlX)Uaez 2091:%8j 2147:UL]Plv@r_ 3394:)7Th[} 5021:>su 5252:j9B 5357:UZy 6916:17= 6926:B(3
es||1|62:1BsgfYR#.<)#@bMj2_eOy9<Na%>0K]9d*7SB{J_n)r!_H?+P5VMRW<NoG*I1[K(+{v'IG 722:b@@;NS 1629:+i/ 2016:Yo{ 2019:mB. 2032:qvz34q 2615:==p 2638:e[; 2738:FKH 3036:_<F 3067:WQ+ 3367:a^-z>^ 3436:&+P 3457:zf= 3491:K%2 3506:k4> 3530:/sGIDFd+)vi?TS5w^%o.+4m[k+<3Y-!!?/MC+lmhkELkdg3}1g3V^4.h&/[}Y1fVCMnSk1%NVW#.)giV& 3558:o.INVxoH*lSO>jGpy!rp8FoJ!'fe[- 4148:>YN 4855:1xc 4905:>s0 4944:^gI 4976:QlR 5111:>hD[pz 5253:JyH 5358:c~v 6128:r<zkLG 6754:gdS 6781:S&O 6788:(lE[,- 6794:hpLC#b@lh 6904:b_a 6917:kO_ 6928:x9L 6961:0-s 9981:,Q]
go||1|85:bdPb/mXl'V8230;6FZ 724:w^'rf8k'Qofe?'c 1004:nxKelD 1007:_u9 1010:YitX7IzM!)9<~8C-%dVd@l_U%Yooy{I~qf_Yc=kIND6_+aez 1027:zn7 1029:rE.ea. 1539:N_bj5HQUD 1600:r3C 2006:T+%Bd~32f 2020:{pl 2034:2,xUFC 2132:tgWfc% 2150:T'2LP< 2175:q/F,M8 2598:F.m 2622:0]2P=s 2704:)lO 2722:m~*%oF/]=&{_YUOqD-^X;b!z.t<FQ}x(=f{u=D<'iKfrx 2739:oj[04~Msfg&3b3L_dAb)o+%[,%E5?Y 3116:0<r 3325:py* 3336:70{ 3396:[q8 3458:G+c 3475:&nb 3507:4g} 3519:t8^ 3523:#7} 4107:OGrC]B 4128:{q!SQ}sJA 4135:]B* 4149:}ErU0* 4736:JMr(!, 4748:e72 4757:/@.3[} 4782:nic(#X 4793:[_N 4856:yUl_,aZ?[RTb3H?ek'yD*4^Qj)POuF)l5 4906:O*is*v.>=PSljtf~~)'#- 4914:SwrnpH 4945:ORJfoK/(_ 4959:Wmx 4977:}pJPF]O7z1?NcVZ 5022:-xy~OK.d0 5087:!am%MU+B+%;'O*e 5113:hG^fELO5~c.J%Uv@c=Z*H'DhIoVYJ^ 5254:~z5KtxG0vL&Xc53eOU 5312:N~q=cI 5359:!5,!P= 5382:q?nU_u8dZQ=!/lz}TTOI3KSy8)Equ~~5J@F'p2rM~-V0Xzref^P&biwf766[eTr,Dt<v3&GXw^y-HhEml8OsawzfsBmOVkHrd1/?BNy&h~QjT[-S{=Bw&nkvXpMb(}F]7i^f8'SvQ~ae>TBQs+LSNVma_/}P2]R1ivq*AL?^dGozFWa]Hf-H*YYP{vC?.Nu1JC)aDkHN9Lppl;d@2;D83Rl76m8?HukO@tE92dvmv[*VER5RJxyPwe'J)?X; 5600:*f= 5604:L-#f^T 5664:T=@ 6837:pmU 6929:&!J 6941:0K] 9983:J++ 10048:LG0 10050:&1h
ma||1|91:1]4u(ZqH<{SN 1031:_@EDO~4u6RRer<~Nt!<6#SP!h>J!=uFi>&R2+T&k?X(=a,P%U<boifKHx*pPRSkWioG1jv_!K.IHP%c_g.tGcyCi4l/A+tB) 1067:*V)s@a9zk?*Xo{S_)gFKH;qGCP! 1544:EkOhni 1601:FUX7WW 2705:hhG 2718:1X?1<n<)k=ta 3369:&St 3459:dyu 4109:*sToi4 4203:Fb]}a9 4867:Cm, 4916:hmyyb8 4982:ok/u!&qO(%3o 5025:yz7 5066:_R-v6pYd!UQBxQD 5185:.NcY{Y+)82;9)/D1)[gsd*=Wd}5 5260:@Yj 5314:cn[V1>u[lwJpCv-sW_tq#Ui-M,) 5531:0QELR23z+Y26'N- 5537:}J#QZ~ls^]MK 5601:L@vVm~ 5632:NeP%.0 5903:(F0>B( 5922:%Lz_;vtPY}cerMBKGjk'7%]M?H{!HJUtUos(Q_O)#Y.0H>a9tPM*@*#T1Wk.P=1k1D<J3NskEdFY~i_pNPF]XAG8MR)0T7o_Aypyu5uq%g)K7@b7sTU_-4&05M7cZsrq;s3ZJ'#.wR@>jxX9EOwNiZZTgd@zh<(X}om9+ua+WxUJg]vTd{t[Ak{5qJRaRVDc=b;BJ-WTnm?pXs>oyi5PIz5}b//R}5Kp[CS(s5eIuv'YVZd[RgRM)i66] 6130:}'H 6574:asw 6580:0+/RDyu#a@?I+OR1c(j?s[/12xZ[km^%xsw~C/I4T^aG] 6806:gv& 6839:?tml9&6AGkEgGn0;r[ 6846:8u6j}UH]NqaW4UW
mg||1|95:b/O 97:t&,Ly1<F4ld5V~4@(5EV0KKxv5m~Et={awh/vi?Ym(m>]v>8f=;w2W'*]h3~4DC6L9xGS{7p,%9hEO;^Gx9@;Mwd,5pZNz?Kg0TQ{)r<tz;vSH^duVp3b>O}Uj#?BNJQu!~OR{pL^/jl0^]Mw7C4O+N)HTXdq3W)zK-oJuH<L&XYBW5wIU!wDpzkIinK'8285W[MNj-CoCiSNeG?)y 168:2xh288RGUI>Dd&9#wQ0-sf>2^Wd63g~TMjWEa>{L*ncIbk4asAL+OG{#Y7]//A+k%[hfrKa#MJ{))c 195:{M!Pjd3MHss=J9=&TmxIAn+M#p%)N-NAO<E[PG%9'b*zx4Ju}?R 729:7uA 731:wJ/{SGR%TLDzr(#suVBog~C/BA9tV-!BR('>'%M(Vu(.;T%;eN{9H' 1077:e@A[j3B>kO)=*pm 1085:/Wg 1088:&^T/4hZfgh/)6~(Xa.d-);lk=4mH9< 1099:<Xo{r> 1104:3U' 1547:=ZP 1603:S+l 1616:9bLAl6WTrNPw4+L 1628:?yJ 1778:fCwtxop'q 2012:[=w 2021:D#7 2026:-k~ 2036:we9?=pJ@C)eSdpj 2088:#jd7I7 2093:-Ir 2134:#o>V'F0#O 2177:enf 2586:6~hG^o 2599:p&&%oFk&CT(77,H;a*WFSiIG<-q6ef 2610:LN]D<xD%- 2635:?Mg 2639:aV~ 2643:l5<GWv 2664:pQ[P.fs%E 2670:)K>-=] 2691:fh3 2697:+!& 2706:J<B[(q 2713:-K6 2749:>x%PPz?~Z9Fk6RzR9nxaA4}J.j9 2784:5]UQ?,7EL@48Df*JjjjxXfRgHyR-rJ*ggT5%Fbf1E#c[.oMJ 3117:7g(18/ 3120:P-ChsnE}. 3320:_p8V2lG!F 3328:EP.f>.ROo 3337:jh5 3346:fnR 3348:@#@ 3355:laX(MF{k- 3370:#k4]b*K6P 3408:Iuo64* 3419:uLD 3437:oLSF#a 3453:^^J 3469:IL;]Ph 3485:+a7 3492:%pM 3520:Esw%QV 3569:g%rF17&f?lZizd}@IuU{5NBZ56Qw[1XX2%I]'4ku<i880FgyY5jiDR_B8qq@)G@-y{<5~l[}i71zWtLuEKh0.agK3eiHshO,]@w@>GhAon0Hg1@Bc*WW;U}1K}S7dR4P+bDFF%U5?rHl7iBbKsUM1'}x=czboCCz2l8kszaHMeU4HfPb/T{z@^J.l6GQK7*VN8Cff<w{Pn2t1,9~ixpGF2)zdOE{Y[jb%PISD!h.{of6W,a~HG_Bd+Z0ByC!S_}P5t'c>##][mJ(FB(EM-?1-*-(~ry3S3T=XPxc;Cv_&>@IJajB-DRtaTFj])#fT6n.AM+vC'dDrVt_dx9LACt+1DugI*394vpvdDqdyV/HlsT'*[=UlJ?5zAgO_mR%=qF.#^KGju~#w1F4@xaL2VIiJ=Us7)=T46?8E+3/z]-=98.4yc>[zQ^yXz5=~n8XtJkZEFBH0_~W4+XD}ywYk*Wno^8rIb7;8(W>Odh6x*i6.K-VbLuz+ar5W7!VHp?wRrT7U)^ITd,^?eYDJ,l74'n0A&7c&Sw'0j^8~,7g.}/Sqp9st%5uBl(frx0=v<<Mn_C['D<Mw'f{<T0k=KDEA7;F2lGiQs#XG)?u)b%v??-M~SKnip;zgk_a%l~S@=2*^^PMDv!i[_g0^Te<@dl6spdE+bqP+_7Jo!BrYH]4~u,qe%[)xlaY4~z^QJJ[8*cD-Ef+iRK3G3?w6Tt#]<o%][p>kV}U@I22aN7I?~{T/r.K&o3;/P1f#3#A~w_zGHZoc)VmKO&<w5q6O'jpPjg.0an<[E1K{yVP;b][HceWDQ9^F*M@tYJ#p^=MKOdo)B)WtT{%dGC9Ld<-l#EK]04ARP5{k&K=[}64{GPufSg-&]6d*#.ujx<R2~)n&i@9oE11hXz!Mlv{b*]S_Se(^'JkteUHRW 3876:&+0^vtl>lpzVgE/1uvK)34U-?'&-iTJbj_oZA&Q_hyYHRP)Yn>T^zAn@KcOx!&{LyvUrDK4mH(Eox*eI-SV[SDoq.wa3lXyRKW*KAXOx>DeB9E*kb))Th_G;#)4EF6Vw97-MJb#l1rfcq'[2ta~@UBL4uTyuO(-0VGSM>'_1__~Pac85qXOxtLvmy4AHx 3940:;Aw@>5rT*iAnu_p+<*~wwQN+-Ori.2c1PFfR)mTsa>=Ez.D@RaR+)o,esW!0Tq]l!o7Lb7m3d06'lijwy-/yH'W~m,#d#(b452F.ZhUHqQYkI28hRu4_Las4[WZ(8A[lXB@['SQUd=MNy}m_-tBGv2>.%%Rsr@U7;~}=a19H!hP^N+p;bdbW;Fc!yh7<]hHG.Qxv'TUx/0'L9MJT~-IC]nzM2~8,^dW0{@]60O]5~G=b,u}%aU=rT!^h*oXV,7[p1{'V@d0po)gH2ijfYGFMjOY=G(=~=<T#ZdP=OM>#xN42jc)hu@rvjM/<K*a#k0WUlE^wGO@QN2jO=Ne,NP!(cz@kv3uRQ%l,VRls^vc_Qk/V6Iw}!eQ6WRfkC3QThf7@Nq9r;Ii-p!~Dty* 4074:Q)lFa-aU!)8m9}u4*sFKz5RwA/ZnQzJ=!3nI'4Iw6-v><J8K?m0'}<<DJJ77wT8X=^H{.8m7i6E-8_](f 4102:L[] 4124:VaM 4151:c27XFZ]BNihV}*8%5#HK&-eJ'v5E7sCEavu//UL]zp%,,/>5@b?o#qj-H?VF 4172:A@cNdWurY;1ri3HI,O%x'#AvzLCuCH^Gfqy{7(4,3NO}FjcYc=C'5hDWAo== 4200:V]t 4738:YOQ 4784:ZVy 4792:TMp 4794:lDR-}5 4798:'7r})1Gl<&bUH3~sJya/fi0r^#V,EIZ0AtGNHFFUgk~C9 4918:ZR-gBu 4986:g6) 5026:cxH]{@,U( 5092:e)6]gJ 5123:iz! 5541:>jS)OV 5653:'H= 5881:FB4GgF 6131:mA3T)i 6215:C(mSnv 6755:x_U 6762:U6] 6770:gkl;bo 6790:-f5 6809:i5W.JFWr7<k>RzF 6819:[hPbJeIhd 6851:o!ixR6 6905:A^0 6918:EP6Fo@ 6930:=AW2kE 6938:A}p 6942:7e4 6954:~!UY8P 6962:X7I<95{E0 9986:=C? 10059:my0
ms||4|212:2Ibq&T^()@k]nT/ 749:JqcQ2Tk8s9Q*e<wwb! 1108:hA*Iit,)L_B8A^=Y8-Nrcr?-mPw^d,-1N~u?>R#6E#~h'Mg1 1125:G*;Z8[-z.9A~k_=wfQp,t72kf42wP9xzr/}P'PxltLK6JyD[_FLIY31w)^[i 1146:~-Q 1148:U8xMf+ 1152:tWoX;2Ji5Daj@ZO 1549:lD!?Ec 1552:'5F 1604:6%c 2041:ZtCrGJ 2139:nSS#^tyC+ 2152:G6y 2178:2NI 2645:b6b 2672:P<d 2714:VYZ 2759:@LkDwZ]?&sw{yWr_Z0exx 3114:#S/ 3145:5Q{ 3156:B@}qFx 3439:NAr 3454:Xu, 3471:QJs 4192:oTV 4759:){9 4791:1DK 4796:</. 4868:jeO 4920:0/Z%Qt 4987:jym 5094:51{5U7vJa 5124:jE/a6s 5361:HaB 5543:Xl_>@I2,x 5607:}>^iYS 5665:HA- 5883:'.1 6772:M?C 6797:afe 6822:ubs 6906:z9T 6943:[(#
mt||5|217:ocv(A%+wvW<ti%d@8?G9R8gP 755:x2Xe8es@x*1c+py 1157:=*L^L*pEqdGOzT>5?r*sTgICEn* 1167:a~ejaCR>_IkgP}i9jr-%#*ew 1176:}sH,8d?hu3R.t9@Q6n-Hz2u+EWZ 1190:}>Q 1553:Ufa5%u(ZN 2043:Lsn 2153:70._/-Fd^RUS 2588:m51 2626:N&r 2698:Cx* 2708:@8KFqn 2766:ECsnwe!b74Pmns0Z5Ts6gBBTU0_SYb?Lj3_X/P0YI9eiG%Sw5y#-8_ 2800:2lA 3358:MoS 3373:6+P,?8 3410:6E{ 3455:'+{ 3508:R_b 4111:#%F}.^ 4125:3Jc 4193:qN+ 4739:BSI 4749:pofwor 4760:SC? 4766:7JHn=45=a;9b3F_grcaXNQ.yYiuqP3 4869:zh,{C#{5M 4922:i~l 4988:N!Y 5029:IS@opE 5097:8)EzL9R5R 5127:K;[ 5261:GMT 5323:D7< 5362:_N,#k.rnS 5466:7-F5HqM!/tBAFrMD?xwiP1pG^W=eqVI2X+;@FPc_+!e!ki]wqw@4dx<UY&tZ.F+R**wDmlUBUFUlN_dK[rcRJe+ 5546:b6U 5609:dXG 5905:{)_ 6791:C&b 6814:pO^ 6853:9G~ 6932:vi? 10015:=6_nTtR<o 10055:IE)=m; 10060:))&^%- 10064:2q)G*A
pa||1|225:H[?XmgE1p.&<'-XEn1'rHOOvtlFaETEzx8f%U3r*q&_}[K!47<rn,ml!.zec7rB,=R.B8=Dl~o9Mge~7FDH>}[t/b) 760:4R[ 1191:y&}g9pMspQ{TGjbL@* 1199:v%-0ml3NF(lE[&zjcV,L~fh! 1208:zjt8!(nPw 1212:sF] 1219:nhar@vHvP 1557:^O1 1559:;,{0L4Xx#~PImr% 1777:Zt8 2157:5M- 3375:1hF 4872:v7_ 4948:hmGrDj 4989:F!% 5031:Mr<LBW 5100:%ClF4W 5194:P7Xyav?0JSJ9SC? 5262:eq/ 5365:}q9 5547:[;kt!X 5884:bz+ 6422:Dy}K]3j7UK&F;-}*.6NvwUPx)rPQ[DCqFH_,Q2T}}+lab>68SdD;.(cm.Z(pEM'7wRoa>Ir.?Z]?9&nkIKQigu<>yw;.Ow>Z4+jAz6%,^#Y8TEC^2n)3h'UosWQnv<!FVQ+[qP+s5{kDrSq((]ncGC5W?85MPDW)*/YRnG'x.n5mA{n'E 6575:+xX 6595:YnKMQG%M!akP 6855:ipS+V?I(RPSK.3ikgc 6895:S.> 6944:OdK 6974:<Y*
pb||1|255:'Fd.;i 1222:M!wGm7HRy8MO2&@fCzW%#B@px5.-_{J9+5UTJ>v5]n/A+5PI#0~ng)AxB'd22pN[s% 3338:hed 4923:K24OLS 5033:NaJ2k* 5071:oc~UQGtB)4.9 5199:v4Tw/%Ka#)o) 5263:^;d-!7kRC7?& 5324:29u 5366:'3qS&O 5549:J*TfTe3/hKF+eey1586op 5634:EOj5lgvuf*X_iqM 5666:HeqZF!SX}+xA0b=Ft0Z_p 5885:uLyntk^fN 5906:*huw(a 6005:Rmm9ss5h.sjGgC'QK1S2g)SOu&!P>#9Av7zh[no3dV%oEi?.338OOvjEm-u)%8j>TS5?rbx.Q0N.t9sXMjQivOM?lBW@#%?cm![VwkDr5W[E#y>{x7;Udc*yw]_%OMpV8sY0^dh~URO[c-66tHbrX7{Id@v2,6T)kI+N@L>x?JmKk=ao.Q{}X>YSg88WE2EecLeV=xzr?O-2XfWj>af&x@i&03U!NNp0oItzX*paQy31C*w[%*/dN~n_<wW=00O{O;^YA.z;Lb6%n+/I,IV==%RJ!IGaKwGq(<H~vQTiUc_g8x(yqQ=xg92sMrMx#3Ar'rStie4WbXK]?Y2^y}9]ox{F&eTbeuI&)pr>z-i!!U3OIO 6217:ibO 6599:)=cek6eNYCS>cyTATiKAC9>mTd0{jA^^J%bKACbZxecyCi4lC[gUd1~o9J3HPyF;Ueh=T(-AGCSRQXcfLTs!DZmG1L 6863:i72 6896:p;G 7366:mUC81w 10058:5^C
pe||1|257:a8UA4FSKS 761:y*kk!qI8DJd'97Z 1244:[L#f~n 1247:7p9 1249:^iS}Qa.Fm 1253:^~qI,cEzk-&P 1258:ZHh!OLF}< 1262:@g6768zF>5h13/h!!s 1269:)i1LH. 1272:3?R 1275:!/r 1567:_{_ 1569:iJ>Zol 1605:JAfbZ}kNQ5@J 2017:MyQEPO 2044:nA&<?Vvf> 2086:v5m<Mn 2159:3.} 2179:@t. 2699:<)j 2710:v*> 2712:zy; 2737:Q2T 3376:rE. 3411:qB3 4136:w3D 4205:zev 4740:CrD 4761:'QgW+V 4873:DZm 4925:o&8?%pQsW 5035:nns 5075:s5{bVM 5203:IPQ))^B%*I-@<2#ErS 5267:w]_ukH6bZ 5325:%bK 5340:7]Q 5368:J*T-_* 5556:r#6fQ)&zKS-VO2^/Y%g}D<U=q'sY1LROwc@TX.4 5639:!%<4Rk 5673:mb6nu*6Q6d5x1!!?{YM,) 5888:&St 5908:NH_uJdotk2;9muVDu> 6133:z3{ 6145:qVwpqiDr0^CzSujzTMAUPIfdh.bj#ez[pw5uA2ZfKPQVjR!*~Qs2*PJgTe*SqTNa0V4)~,LC~rYK]s)Q%Yb4Vt)+EKBk->QU#Lzn<[mb8815ZyY#N_rU201,/F(]/3LStNcB!;6S^S7R2(D.(>OGKUZxe}wPS&Oe&<3xoUFUTl1,2j.NVJRF3bmnO{,3v/_MNAN?<(6VM17j<3OyjP 6629:h=#[3'5m>Jr_![hIVcrencQ, 6864:f)- 6945:*lq
pi||1|260:>TSeB@I1,pIY/Q~ 1277:_~-#ck.?bFv5RlmyI=QJs=^t&d9YHuv5XmwoSe1047 1292:UMD;DDLkf 1296:#C.<<W 1572:boQ 2669:/;J 4786:e&< 4874:&f5Mk= 4928:jCm+Mt 4990:+EfVz< 5036:-wZ 5077:Dm;S4NV;QE-[n/e 5083:k]z 5209:w@QwlClp20jEJSbiBL0epi[Uool 5271:yxUpmP&zT'+l=Vj+0>iPrYG? 5326:f,t 5370:/GN_9V 5380:rk= 5569:C{KCE06},*8QJ2^[*bG(D6op 5641:3aGe7!{T'Q[{ALj 5680:Mt]ukPiTv 5889:F+'_W-Zr4 5914:4+)#Lz 6134:Nm2)N; 6218:)hP'wYW7^C<nrIl[kAORQYb{8U?s{KMV+LPDO!NJxZ^vcV+p-}XPCAo}h![Rvo@5UGdS_[w[j51hET%WKn~9#U8o?4DHbWp29.WFw*6o}2&<;Cbb.&Dca#*cPHqbf292>%>7>SEGn7]2YPd(g&_Vr)c4T3])!r!P<-#)iZ(J}sqNb@h{m<>m(}(;@Q 6637:EUUWr};>nv;Nn^vB!.b#fdM/;wg#[I/orlPb}W@D?JhEIlLHnwS;Y'pm&7N9.e}rl8*7@pisMVoG0)!*b#,gXA5ZF<-2l4m9MgvaR@yO4{1ucHRyV+fTbfLPL;>%??Mkqo@_;o-+u7QR,%ynhvY#k.8U0DZBPLPjkyO4%!>}hczi6?I>7QN2w2M+'^dHro)v}>Q 6865:%evc&QV~BiYD/dswReY;K;O/{U2P!M 6897:DF0 10049:qzx 10054:sp< 10057:(Td
pr||1|265:.Q&X(r*psxKjo,qzB,N2Vb3vF!{D+Iz+;~U;gs/A^0+aw{s=]c6 766:HlHI{a~Zo 1298:c8FW!/YfMlopy4S 1304:A^=cfK<t9f<xL>wU;mM6NC(W9+ojGi;Y[q/F~%FZu2 1320:#,sK6Jial@Pi8Icg%fu/[LJzY7%?[+tX% 1334:rK/8hlQ)l>mCsMv 1573:_ZOp?n 1576:kW4@JM 1609:xlJ 1625:/u^kuJe+0 2047:o#Wh]Ph^KK]q 2090:S(f 2180:6g- 2589:Rz+ 2617:i6E 2628:KimLCP_b(Y-bAbf 2636:WR_ 2640:E)B 2646:{CH=-t6x4]L2?0c*k*{iWcyCO}kcM' 2801:uU/Sb<O^!)SOwk8<KBf*7N&Ovi?Fx&iOe6[jx^4POqJ+XOX5IFTn2tB{-aETbkTFcF]AK%^xgfi]tpE/)6^Fxdk?oHgVTIB~6y8^~qzoJ7ySXFIqfxN5wmU&rR.X!pq%qs>jER,YvUzy;yN6vKQ;/gX>}d+N!#?nq~WQRVUo,M8ew_w{2!E/knE)cO-nfQ{w0Q.aba5iw?t<@xZX+7p(]W]mHj1q*ALTl!P!XvTBeeVu&neZ!6V'*15HmmIcOQSeQD+Va>Gh(HSL^edOVO,1'%oaEWQKw0J9qw<t&@V@]3E(PD2S&dSlWYA[t1Q32t>ML%kw9JMfKJnqjYDdK-4nVI,3v87;K1AKt6+uJjx?{L%>Le6[kR/%H0%VV4o1~bL+>nv 3068:b9h 3126:4AB 3136:&A% 3158:~-QC?j 3323:8'NG]Y 3327:pcr 3349:6<-xyR70d 3377:vjmf7@ 3398:em= 3420:JNE%p^R<x9F0bo?Tdhw-0 3440:y5u 3456:^GK 3472:Amb 3476:dA?Y+xi4lIQV 3486:4)~.0J6Uy@Gu 3493:sw{nzK 3509:WBILLKboerQksC4N8c 3524:mba 4113:'eFLGS8xa~mrmZ* 4137:Df*2]5{TO 4145:JWL 4194:_/^aY9e}J 4206:V=C 4208:3r1j_,tn<_Py7I9;tOC1ezxv_B8iB;Rg__{OacbCn8F<tm6yRbYF+L5?r0=U1!{Q-F7?mRIDZ]k%cN)f6=#Ym_?u^ZK)'D<o6S4@x1o>bQnx9ts.LTrDRb?2Hw<Fv{EFONG?C)/Eb>R_!C]D4PmIgsxePDA@{~AL^yY>v-7@8%wpjoN*whI]TtWK6)-[m?GSP;bJk9r2B,N}8.+zFDM2D3WT[E3@B>MWmqs46z~gsdD(?Og1-@QaXNmLru9<RsY8m>,#2LNFsUE[jc,0*}YuH;1jk=n+f^xVVEqiMdd]1QNCmWI(RP&77Aw~eG!AS9Af,eQY=*pprV06L&SSG=hg5.T/T9E!Oll+pLWv2(pNl'6U]LAuo#><Zl!_Bdsr! 4787:a27 4876:J_a 4950:~0AYF/ 4992:IEx 5037:wH, 5102:#[= 5279:nu^XW> 5327:7;wL3I(.; 5577:F<G 5610:7iTe-^ 5892:_bJ6t{ 6136:S{gB)g 6773:y,v1SJVDA9C! 6785:BKC 6792:0yj 6798:T0k-&6 6815:O^4-+LsNK 6823:O<2W(]BC+_3obI- 6875:4imkSt 6907:PWm-8_ 6921:pq@3NFpeT 6933:i3) 6946:Dlo 6956:Z[0 7365:S}Q
rj||1|285:g/w 287:xQDrI8zPm&StFTePw' 294:n2tmFn4i1^rq^sxzn]Lw>E/u9*m7j}H7}~YNQXKqIF_.iq62i@9!4FT<+1?mlZj5^'#<^AFVT'UD_Xvkk!hn;EX}z2Wyq'd2PIv*~ahK^&Xll#w88zB## 769:r14i^*0w#B'>vopc~v0ce 1614:54L 1630:~Xw 1781:liMvHzl78]E2DU] 2010:j<] 2027:*8Q 2051:V'b7)rRHP?c^ 2137:68C 2667:ENj@zj 3070:)q? 3160:'<E&j*{PY,[OQK11q@tl'&GC'DGTn%4u*/AASOb#sY&bPy=;;lc-u)(hhAd/!}zN@sm}5k@tLOH)p!C=1SD!*O3X7I=*]C1WW1K3u9PohYo}eB@Il&o%N{J}AV?*nWIKvh8a%W>x-z?mrBAY!WE-VD<8)qdV@/]B@.H6nTcm80ywNY1x9LJj8'1=%)c?-eX?=A}1IlBx.t(iwKX>+,ERHl!.6~h}U#F'_H;{R&UMHsMTPjY3l~j{p.t8fcRp^GS+3[m0* 3248:9KyNGeQyMQG.s!xlA1+-Vvgh.4y5UTtBS/TzKQZs!&}iWvaB/>vbQbO!PqPGeXjaEQ.qa?j=P.*YRn>l=ow,&bnnGVKXRb0^{kS4!d}(TN)B[K(*#&)zX?f[Ec#9evB.3DAK15zf].zm%{W&tz!ppQ^^lt&@A'O)3~r=K7y+S&OE}io=a7pp]oxZ[jvB{ls^7c=d!,DZmXEXsYayAENRDm5% 4101:bZ7 4797:wFQ 4877:-dpI/8 4931:rE. 4952:2Ib?}5 4993:3HH 5128:('L 5578:9Kv 5612:YQK 5683:{#]f.2 5916:3nI 6280:0Fbs~f 6757:Ge6 6764:if^1D{ 6778:sV3 6800:VI7 6818:]p= 6909:t>QhXy&Oz 6924:Ax1 6935:dAt~3f 6957:Jc(j9B_)g
rn||1|333:2uD?w~ 1363:w;mP6J2#' 1367:hAYP[N?x+ACQ8U9Lo}O(4 2055:W[E&}L 2163:Eg= 2590:4@Mi#0S9<q's!O?4.4S&O 3123:9^@ 3427:TK? 4835:sw_ 4932:XFe 4954:K<3 4994:x{s 5038:+SY 5104:frY 5218:Xn{9-)&cI7.i(dj(pNA;_n)3 5281:[noOG@3z^yeV 5330:cYh'^]IwW 5579:Stg@pg 5582:mTcauj_i( 5646:<AC2Ibh1Jk!pOkSTck 5685:!z}<G!6ZmGN& 5894:ko6V#K1,@ 5917:a[2tBS 6138:[E>J!I@R!%PH 6283:J108>B'xU=)-,w6>TSh=#3~facwb&D8j->Q['mGb'cslsCkLoG'VJ-uj*}ErH((tce}ds&OCL[kIT<f''#G1=eD#0Al!.[4<.oYKAC~WyhFm{ktu=gI1jj9BY!e1!ph,oDOoo{@]sJWL@)J7A2Og17L<oAzcT{]OIO 6576:_~nPpq 6702:]Ag*gPvKHz>SgysC~Uab.4jC}xDRv?zQ!V[O(-,vi&+j0SV[{.]Q6nvB^RaRt_Q<>-PK@Tt#JOC93,Jhs7123@dDof7ppl2.%Jf%.0zobr{!4JuW#i 6786:FFv 6877:Q'pyzp 6975:#d,J=f 7862:Z]f
ro||6|335:4mo!7UE'9nkZwxnhS52.E}/7D=}VDc4LWAkm 2673:vw@ 4118:,}u 4201:nZ*p*n 4763:afc 4879:QOe 4933:_.^ 4995:ZGP 5226:7;wMWF>xEt]n 5285:IN*hCr 5333:j3J 5372:/co 5919:Nl/ 6481:hI*w2W--tm;VcK3z7AO;SM/Xjdcccr3@/#tV^zAr4-iG]h-7Q<]yrjoGn26f,u;vD~Qrq 6807:y,_ 6879:n(1
rr||7|347:%8j1}= 5334:,_B 6504:zfs.}8Hl7#(NbjFT-do/C@q[+>iV^dc4.>fa
rs||1|349:mkGQ#A>TSjU51b3'yiTpCYLe^RIeDAwd#Xp2-?R5A1DF'an}=MEj9B>^kk}Par*50Z;62 776:]%k))^p@DBs@8w'SxP 1376:;9*a3!T.)Yp}aBq2ZtNhEQjKt3[e8c 1388:pft 1390:VW%<mjb}j>K<XHFgAso>-81m 1399:,4h}TWS%[{pncbyCh9 1406:I,XGl?Y;m'7s 1412:)FrsJvng)Ea6 1417:X9QpQyiZv 1421:M]Fd@d_=[/DAn^kzUB_>c 1516:aqM 1581:51! 1583:qDTt32 1586:dVr 1610:,OR 1621:c%o 2011:jx{ 2028:k=O 2057:ZPlYb5~Zcy~4?MuGuW0N!ak*oDTAzc 2142:73s 2164:bTs 2170:(sR 2613:N'M 2616:pPu 2692:8wv 2711:nG' 2930:W6xlfmKAazfsP>rkL)#s*acbq~z^3{ 2941:,+1NLxS&#AG*<S!BV~i9oXjn@p6 2951:/MaOkPPmrq2]M0h]k}WBI,m!^0L9fKhau9.EsmDzobZM7OgW)Jbxf^@,VCp#nJeK963P,aVd}Es<m#)bCq1~BkDin#<5LaDsSWkJ*TU;h_gVd0*J@C.B.p,9[iN^cN,e12j<rh0n*p4Zs5()DDST!e.K3Oia?X_iqNF/'z86!kR@d~V5Ai>Fn/6sNKCiK?xxb=_MeC.va.KxTb.8K*1+rsl4 3037:mtRI+9g}Q)T4{b^Pt4,SNS(Ihz@%&h7-yh<n%kw5O=O2TZ#D!8vr&_^R1h3Ob9hM*ZinA.<PYS87(8!fXWwt2ax<%* 3071:{zz 3115:Plv 3119:aqA 3125:)^l 3127:%lf4rioibL'fI1H+xH}B@/UL 3137:{X5qWa%ZY 3155:3@/ 3339:-paoMD^uG 3360:z5D 3379:7*YRRSYxP#HTK]>&#D{FW5DDHN; 3428:6dr 3480:W9} 3495:+AW 4131:Q%F 4140:1#^ 4197:i]= 4335:hs1of1V[(A-hNp4BZeLU4)5zm4B<@OsTv@sh#bh;8p.F1#-3-S9Z*R~Aci{%4v=@,WeU%}[HI;nNICK&16i*A@t%?cT;QP^DDW(HC.bX7ZXr@DO~KW]fGz-IlDjpgf'}hH&E_j+Bo%YONCitXI/&R2?6nC1jzj.LLKW>zv{x>NwcD(8iT4/v,dK)VO'6{iq@u#y!q!).!^ZmY&f63,P-TyWt*v2{Z)sb&z&jtB~KBwVrrv%18@?AYVxq/>r'V@(wD.g4%gp>ev%dvv<8gX0Zl]Q8#kcF8Ep7,)+'WGO'849<u^5Jf.v7I<j/4b;!g6p8F1eoTIzDk~G};5)#Y3]t}VF5-rEraIWyCw~<OlY1-dFiOLIF^&T9%1}YzL9.W8iv?1*'_mx]_K}Cp,=N*o~x(.M0<Q/qZk%z?&!1_]8F(5.gOCC7+Va%Z%Qva6-7KjqN!D.f5Vh+h=KD)_t6ADtPc+I1Q-(~WM[Z9p@[Ect{rh0Vk>@L.4<p)S/W<v@uyvKm0NQ&*#&PBZy3PfPcq[zeUXT_Hp_aTs!q0.*Pd7FGDZmsCVT.dDP(;3Vi/J~fa?7@^wQ!%35BIT4>!2W<k{XL.c~fIpir1s9sEqj8/xwMaAjvA 4813:w~n=0i7ygZv7>U>_&BQU#m4+ 4880:[&< 4955:ZAL 4997:,Yj 5039:Hpr 5105:{fQ 5130:E2kT)+ 5335:!><st@ 5373:qI>*qN 5585:5O-I!T(2} 5613:}g9v?R2S] 5897:w]3 6142:aMI 6578:SHo 6766:G%p 6779:vOGb<2 6787:9j~ 6801:[gn 6828:(OG;8o 6880:eyJ 6925:]&t 6937:0L% 6947:E+/Ky1 6960:c@. 10051:HE# 10053:Ixx 10062:@9M?XB 10066:+6v
sc||1|372:(a];sIfgEo2+i!LTo}LWnpqc0IaLHP{AM'xA 782:aA3N=P20&peCyJ]*l[*V#w>,idDOdX4lQcnp 1428:W6mSp9cf+nx_Q^OKFMBM}sO7egOX,xr.ln3*%(^ 1443:6t{ 1445:RWX*53IT7k7> 1622:i4) 2067:;]kktm3EifSc 2138:e@= 2165:+ku+?x 2181:}AH'ah 2618:lS4.#] 3023:b?e%z}RaggGb;Esvs[3SP4jIIoVO?. 3331:vH72-Nhun0=f 3342:S[@ 3352:Kp[ 3399:eV~ 3412:!<c 3441:ul) 3473:IGv 3481:RT3lYQJBN 3490:D+I 3496:K?MbkTsyv 3515:f~* 3522:v1d 3525:xzg 4119:ah^W8x}@^[fF;@d 4126:f>~4aQ 4142:/[J 4146:#wD 4198:P2V 4207:J>c 4542:(-0yw8i5k;Dl6_~WQ+GrFBZe})1.Qe']K(Y[YbGs^X6rk,t52D+c}tZXBBK3341Qcz[ELlZzJBL_tTFwK>TSYZakKC*[%iOt@&;/*I04fNNV?FgLN9F]S,;K6iL[<2n+jf1Omi(PNeu0o{OJ-)_K{}6}b1SJhh>]<q[V[?O7v7kmk7>RWvK>3PiR#<b/)R<vMw'3yH&'bV(D@{YE@3;iy,SigkafZ#&~2jw]5Svgahs/tTEfmg[^5ed[uUe!'3)7oeOSdh<nAg@mO=CPIIm-WdP,9{}}r!N.D5EV,Hn_<@1KFwsb#A(joUYgNwLj?OH;{T0FY;h(STX,.a]HmQjqSV=v'H@CT}h5Hme<wn1HQ%UYXe6bZ53K!p-;WcCz-OO6xIyM5ZmXNS}Q4,(e(RhbrcHslQ)UdD6ih',eP!a@9iA!wo(1_t3#n@vmcMrMcyCOqE_#{UFUK>ui;S@]TXu>@uCJ3IqB0IrsxBM_aA_}1(eZCtPSD6sNKoCQzobLax(?G?NQXqElsB~M@Zl!pxE~V]>Q6i}X'4IST33UuETi@Zqsnnl<u2F)5S_.b_bEa 4744:4o{ 4821:FJI#!Bn#j}7(#cd7ud,&o 4956:g/# 5106:lrAwHi 5109:!)yJp( 5287:=M. 5375:dW^ 5588:BbdXTz 5616:5?r 6802:H=9
se||1|384:(Fbp1&NN{ 794:pgh 1449:.}kp_hSQ}P/6NaJA^;fc' 1461:y]/8;.;P5V^, 1589:nhc 1611:=?ZvW&/s? 3413:nzo 3442:(&< 3484:]m3 4998:2g* 5084:AI5 5231:nP; 5288:6<tb%UR6+ 5376:w.aY8+ 5590:#N]V0] 6143:!%< 6337:i*1D[Tko6L7Gv6o{zd+&8FlJXS%}_!F,S7en~k~h'22MgYh_KBs]Y>(3OctLn^%;g-K91F'Xu/[wZYJOCZxDAB^&@F1!4OqEhGx&WQTlPIoVKa#deIY&h}<. 6758:H@a 6767:aIG 6881:w&2
sp||1|387:P?FhuS@LD26Mcx?QK1xmPOd;^;d6aJ'vyW49uAoXKUX?)ycCme%V,&L1dKUmg^QdQ1!E?^5m^)?&lNn7~ylN.<N%VyZg/a;+sZy,.h8*em9kEg.qmn)%XKfCoAJq]zFDyVJwOqS)7TfE5Sv;(cA(M8N36kh#{0/redy8=v*6-&C+#d/yObx)PM2)]23Rm?pajGi2&Bsg.L,C97s9>+oJkZ<R]8m%[)No,ophS(w,f@ghd@iy*xf=zpG%uacKb&ud(@>IRlH5.m(fOhK//6xteu^aXxPla>j!n.4OnzPX1XYI}XLwu}mnGVBn.w&xK#(l{'c{uLMmQj+Sk[qosqvh3mjfS;H?MNPysJrH,K,#5zQ_=YFc*jAP%<t7oS;17 515:%9*cW;Kf5 519:cm_ng/hsgQgpmXN.ls5qY-^7f9>/.?EQ^cG,}iW'<L!nchw)z!ll;dz)9;Dzx#3<,{DeYZnkK]?^>;**0>'}KL@F0N_}14P7OAlrQ^ilsFA'7Kx 557:2Ypk?,56{70{A2O^h{eN{=Iz[+UpSMMbL~jjq+pN~0gK8a,E?koR;8~mSRnh{O8>N3uJXlQu 795:<76Os7sLFI''awX7goGpXpr&c@h3de'V+{u{[wv@r_1QJpBoOSuI;I 1466:u8@Nch 1471:gMh 1474:6T] 1476:j[m 1479:pL& 1592:(!<^IG 1623:FCBih. 1631:vn!WL@ 1786:!BK 2013:0!JwM>.Yt 2023:6Bi 2025:.-g 2071:Qczlk6 2074:BWAhtHO_#Jm;Ru8b5pq{)npxHL)_L7UIy[nC 2094:kA7 2167:pTP]Uf 2183:lq_LY+<wOGG~-mSnf? 2190:wPQkw#Q~<6f<F'Zzfs!CqXF[R?/(<f*0lpEq]SOtrnYznXa)%e<w!)va0eyh?@}ImSQ}[RZ9RJZc?bp0e(H9~13nwCORZeXf%}mq*AVc3;V~I.}SRUrV-vPn^hXaD48U?;(PYl4_X^Heq_ELEEs^e^/avuo(5s{P0]tj_e*qx^4+jCW'G5{G}at77BJ8B0)82>4&N&Ex/u[lYVYqk{/#6n~z+fX^>/K+N@#g,Q/;?87vHY'Btgd!v&uY6sDH58hU>)yqwEE#TNT'3U]3v-hSip~g-g}n~6E#<ETv=,GwESqRV7^DIA*I0's@kHrBHlFCW&99GveBOcuyrjVl/aKqY{e^N*nWn/7H>y&zg-7@*w[AjgO5!fN.(_KPZ_Zr.X)U]M*iTu+[c7iTWt39)[ECSZA}wMHz@M,=F=!1aJqHV/AN0rEg;)slB~m=&](+oshDV7SYdGj]b7G9dS>wXxHGpg9+oPqPxK24G],45t+[5atr>hDT+j~*CQKpQaYO1!Fz@q5Od[u]%aW_Hu%E.<ad4w57B?eDwMv1kBaN{OUqOdpR[)WO?}(>)?Ju7a0}5kCoe^[!4W}1dkx;adpjW/};pLUS-%=y??Y},!1Xo^JChx^%ey_mj?OQmEl/,m>K@CGvjHKrF(<IXNl=EHmw>GO8wKDP3oB]k?T%7+-d{wc]mPVN*B.F5dU_T^]!xRHR3rmkNrHjB#{b{<vs[{^RA%iGoOc)=d8!RsYk)Nq%Oe<w@Ni-kd2X-<@Jm,4e-^T[{}t36UC?DpOQrz1F6Lae7R){Cf~*=x+5O>EHW%+LeQD+VaYUc~y;0sR*aA'(Ewh)v4Ts&Ug)2yEobwyF#H.D@m~=WAIG~wZ0z(+T~_C2uKh'3L>;/M%Xhlsl?Ba>6M^*1rU{]OyrLx3A1V_,<XpH}Z}-gZuW&'L%*;YYYIME]rxZtQJSvFc5Tx<V_t3<A!nJohP{>YzNLnd)vf-W!F*W_j06Lat*32[BKCf+JXVXOu@Q@'Utr%/EW+x@62'L-?T&U43?^23v&iUP6Fyd%#<yKezax}d@Gq?%,Ka#wGj]gJZ2u<kWEJInmB)fIIq/ks48PzM/uLwzTP9?<98D,pbb8hl,?(HELY[E%VQz8z@F@&KpD9mHLgxIA+kxuV!zqmVsl._]i}X-fpAzcXTLTv[G>JNz7GcH&0ne+~*XNGkc 3526:^Sn 4132:hN. 4776:M)# 4778:k>s%dm 4881:.UH 4934:f&L 4957:b<Y 4999:s5{ 5040:Jfi 5132:.6n/]O 5378:km] 5592:/P~iL}BW>xy?Sg. 5617:x8}8HZ 5898:w<Y 5920:}sG-/h 6144:IM4 6579:Q^Y 6760:nSx 6768:20< 6782:[=7 6803:a7) 6830:_1A 6912:bI.LKmQmS 6939:0]C 6965:azFz,l 6978:T/B
to||1|581:2aqoJ9B^1TMd@n{h_s_nYAw-K9x@p*M@H{p.I{a{.]k&_[#W5y4+O3h[}pqo 1497:?PdAZ+ 1503:~51 1633:FE! 1636:,x@ 1787:l.rkF' 2169:CW/ 2637:dx- 3353:]%k 4199:){# 4745:.3v 4764:qum 4788:1qg 4830:!)f 4935:pL9y,S 4958:MIK 5000:<<W+j3 5042:y*/-/y 5232:XFw2qY 5337:vnSUA;2^p 5341:Q;D 5379:;;' 5597:xzVv)Iv,F 5689:Mvj 5899:q=;JQuYKm 6282:IKl 6516:1nG%w6{}DGQgB7C;Xn),,+!}rMBqe6B<xmc^Tllec)H_,Srz))^JR+.[JTONlDj5k7uj9e6xovt(1~k;2v5XHYZCE<t#-'g5q^Y^~9Gc(Va/)A7,4hA{uZD=1owj<5ey''*}<rGeNY!FV=Az?7to&_.)gh09aAx3V8v=h/mk[FT 6740:b[BI&_H%r&VGbK?!a2,fC[~RjBHO)QN4(ub[8qa 6884:Q-w 6886:V=< 6888:x^<ET+RMi 6892:O>%RT8 7360:MV]R(nM2^mQ2hat
pe||8|1565:=wT
|Emirados Árabes|9|7071:3~< 7174:'W; 9039:V8_hILfp}'H/
|Bahamas|10|7072:H8Z 8650:vC=n_[
|Ilhas Caimã|11|7073:n_[ 9236:)&u
|Coreia do Sul|12|7074:9Z? 9485:XGuJokL>3!*Z-f5CLr{k_7otDmnS~Zg-%N>xS'.Dmn<6#&hK0LLBstPtGd}J*d>=(EVfmv5J^e7nk](oQMTg 10001:o@~ 10013:?aP
|Mônaco|13|7075:NwL 9569:x[>;SK
|Cingapura|14|7076:k+? 9694:P}?
|Índia|15|7077:Q2+ 9237:yT{&tLo&,;XA-Q]1@y8g%vectje9]2AslhZ&3a>
|México|16|7078:}PZ%8<77'n3}pPu 7233:T1<}AG 7454:nV{hoKXfJsXh~!- 7460:=qA 7463:ZeOY;V}-nVOC/{qp>sc=LkLn;E)xfE 7476:mnH3'!#x~ 7480:y]-KQ5 7483:guIK^~0hI?dA 7488:E9-rg3@)]e~Xx8/3{l13QJ?w]K[1Ia 7499:X}E,JXuw;Gk[rUGkD%U.Ol}Z@yS 7509:^}#IyILZP 7513:V5u}!=C~&g<wpka5YuAzc3/uqpl{hxwHVR=1a@6!KqVFn 7560:XA5 7607:xP, 7609:.sw 7678:6FZ 7989:TS{ 7992:qhrmXJCCb{0W 7997:Os{s_q 8000:A]- 8002:9mp955cyYqrd*K(o!9jXj=1vx8> 8012:h9' 8014:.Njt{9cni0aj 8019:y#H6dyfC8 8024:I)SoOte<w 8029:Fqv}vbG8q 8035:H^7zr{a[) 8040:2A)lKAqR@ 8044:K~i*C# 8047:hToG^H 8050:3j,.2Au1* 8054:(*i3aITtb,Tq 8059:NzB.(? 8062:bD% 8065:y%aQ%nU1_ 8075:yyogX8@Y1*O2(4~rU0vgz1)[ 8084:j1/RP[Al! 8090:slL 8093:b}eVV2y{{wt2 8098:D^H 8101:y&?6<7 8104:@-e)G{S[/ 8110:iwX9~-~nn 8468:}yrauB#YJk-_ 8473:1;C 9585:mQ& 9589:,wI&ha
|Jamaica|17|7170:me?Cl3
|Bermuda|18|7172:{x@ 8668:6l.
|Bulgária|19|7173:,>< 8693:}n-bq{'?U
|Finlândia|20|7175:,ws 9087:xP=g]9V@yaI)pbqul.gHOg6h}??Kw<>+TG@&
|Indonésia|21|7176:h,l 8121:oq_ 9260:F+V 9262:5TqEtu
|República de Malta|22|7177:qPW 9838:I/F
|Noruega|23|7178:y+( 9604:4#><W5Li]uVzb3f08'D+Up}7XtvS7){GDoSnGRh4=2HsBIx8cCS#7Z}u&V>qJ8zq!o7^jk)(9rUaGmbQtct4p%xL*rGD!,@YXR;79]pMK[>(0u/Z5FPB+,w64V[TtteSr/v_CvrfaT6ZH9+Uv@'ItH>@fMm&<ObFi-
|Romênia|24|7179:{3l 9716:g5yH[J!B<>1i'c/ 9722:[zm
|Senegal|25|7180:Q>6 9815:EI[Z2,Z&Py7^cM[
|Sri Lanka|26|7181:f<x
|Tailândia|27|7182:%;H 9829:XT<742/?Gi.tglu
|San Marteen|28|7183:x[>
|Malásia|29|7184:D#- 9562:h6LFqLvW.n_[;F{<3Y@xD
|Taiwan|30|7186:<qg 9909:fxy 9911:4uM?M[=HmqLQo)0}/SU>o?@u+teb%j0}3dD%OB4 9925:L?#,}JU=drwd
|Uruguai|31|7187:R=.u]t 7221:?ho 7413:({a6#WWcNm!qU7zp>f%^x 7557:!nc^va 7562:Wp[ 7668:.tG 7670:OAs 7677:LOH 7865:L(Q<>q=Yxh++x/L 8499:8&v[!#[(KGY@Eb>W}#fN4JeWX+7AKZ6uQlUB8vY2H7
|Marrocos|32|7190:On5 9571:KV?6e79k%2mq'(W0Q6ZAJ 9991:_;s
|Kuwait|33|7191:qVZ
|Arábia Saudita|34|7192:sxT 9759:k?p}enV8,O'BGi&Wyiz'#DzY 9768:fbHGr1@jm?Ni5c!5W[OeO&8KTxqgdUMS2M4.5'@)#;838qez-D_ZwrkHKSN_
|Equador|35|7194:xaW 8176:6x*)=Z;_ZTwJ[2{ 8330:M,} 9048:64V 9974:[1A
|Bélgica|36|7196:&ke 7215:ebf
|Venezuela|37|7197:Tmj 7537:QE/FxJ{bJ#Aqnk;}l4>cM*iXdK9 7863:S-a 7870:{'!{,dSMsg(~'DKl5V>W)16k0C)e~X88JpD~BvPul=J~Z;(z}uhTMu6AwrLj 9937:Eo7{(a 9940:Gee_Fg&1oO>%Rdm+U,6,@ 9948:Iul 9950:'xU
|África do Sul|38|7198:wxH 7202:c5~ 8513:xNqWX)>B^3Ugz.%vn~qR~ 8613:aFi,q)#j7--JNm@KW*b'IG7+NlT5HxLY1a{!;OjDmo.@mZAg,bz=X0R%J,n70le?IWPZ]R-G,#uP6Z
|Colômbia|39|7199:A~> 7244:Bj~ 7437:aR%n@ZF[KtNhKrdsi&1!i)~~Pmv#3oZF{Z*F~-Q(AfwfT,'P!KC 7669:kLG 8276:%snRu3hrizdIRp}TR%,TqX8[.cg660M+Cc7iMS/*Q]R9]J_ME7TT(uW2}z[/mk3[Sq??hwPFS)U 8362:)V? 8979:~-Qz&y;V7
|Estados Unidos|40|7200:wZ) 7278:5bj
|Aruba|41|7201:bZ~ 8537:7RzCCY
|Nova Zelândia|42|7204:sf] 9663:!nYny7
|Peru|43|7205:rJ' 7528:}HHg/jL]9QAFDnT@Fz/ZHJ+8ssE 7610:o^F,ykrP}4>^;1LUBp+OD6;CRNzKR/t4x7ZM-X-;lQU0o[I;dsCTMuq,/ 7966:J3etl'g-ZIl?C-F.Oce%SSg-8tTQzWb;dCPpu#+AbV 8498:Pz; 9702:>_C!+~g%c
|Grécia|44|7206:MKr 9175:5A?&*olRlF@(;pw}Rwz'ZKg]^o<8.HXT_L(G-S)6}it)UB<tPcm_/aauRAKA80U.bP#}Q~RE
|Irlanda|45|7207:,<h 9266:aF~!9gEwy
|Dinamarca|23|7208:[GD 9016:HyzQri#9+u;s 9021:%IN1TiI5Xjmg%>ezL?ZU&wrA{5p;Mhw}(AC&Ti=W=ha]h
|Luxemburgo|36|7209:XqT 9529:?a>7iy'#2crICduFg%G5J-J<%{fAIT;&Tebf!lg=e^{'tctm4tMNM(
|Hungria|46|7210:bh'
|Suécia|23|7211:D<r 9790:G4=yo.7nbn9rUS^@02[M_.%&8Id8)w3Y'&otqiy 9804:lKd35T(n]Nv*9lkcBDu9X
|Sérvia|47|7212:Zx7 9554:f)* 9827:E>^
|Ucrânia|48|7213:VsT 9929:nVB/bO
|Síria|49|7214:Hmq 9811:j2sA,k'@%
|Rússia|50|7216:'hw!Ro 9737:WHx+jo-gM8#0 9742:Lb.<@6ykfD9*;QN 9753:{YnLj9v>Qr*G
|Egito|51|7218:(Eh]BZ 9043:RW--.&!Jb@pg/KY
|Japão|52|7224:x}9[l8hJ1P,l 9342:Kkb#=E'(vhVm=.-=)e 9349:Jm6=6m;EtdXHlF<;eV 9356:sAE 9358:Neu 9360:uJqS3np2BI-{-y]IsDB6O5I_WxW_8.0[7ZzAX?O..yxa(6?>14]rZoNIxUKz^brvB'XDz,#FcB*FZAnKo>IM 9389:YHab]U>MN6]>K'g.WVg>,35?VGqdPKjx[)8M#kO&/p5fh3.Rd2sj1TQqYFn!1WyA/8!#,>,~sgVM,FeM,YODA1b^!#Ht)Z!sSM3{Y*iMwaSQj0/(du!V6Jz{5Y]@CX~bqT@j5Cz'u(_H]5u{0Z7 9439:!3I 9441:6dK 9443:ffo 9445:tu6 9447:+jhh@b!4~TEFk#SPBY 9454:3T)
|Áustria|53|7228:MK! 8640:I-Ulnac#Pz!Y^WZ*izc@2H'DMh*
|Bolívia|54|7229:j*& 7582:uFw 7584:cVpb~Pw;M 7629:)Tp 7679:w~G 8670:RP[9>NS&O+d8%^xh/>R<vaS4#{z0%1!#gn6+W!Oi.8/(cPb8j9} 8688:jsduuPa4'&!D
|México|55|7232:_X/ 7459:MkW 7475:mv# 7991:FIs 8028:3-9 8032:m[R~UB 8058:f1} 8074:gs^
|Israel|56|7235:Z';*~d 9270:Mgu
|Austrália|57|7237:K3v
|Austrália|58|7238:fYP 8525:U22Mnk 8528:rC- 8534:<[p
|Austrália|59|7239:4e08/7 7242:yo7 8521:dN* 8524:CX_ 8535:>gW
|Austrália|60|7241:BWe 8527:me= 8531:ILG_Qd4SQ
|Alemanha|23|7246:PJ06@iB%.K9KZUd 7301:{R=[nU+m&W=^ 7345:6]/ 7347:s+6v;TdEVCud 8564:j=jh4*d/3ZFi98*)Cai_9t!5qVhie{DaRbSpF=,h^GEl_dkW_VY 8582:Q-MF2B#T3Y6*p-E 8588:p=dRRI5-{A*6k==PD=x/]3sZ>}.gP!fnrD>AzIluZS;Ch3]%[G<[=pA?p
|Holanda|36|7251:44QxjH 9215:=91Iqcr4zJw,d-lTj5FaN*BS/KZpT!!Ga
|Suíça|61|7253:a]IAToMY5Cll 9821:deVQRrWyIk4! 9826:v)y
|Reino Unido|62|7257:~8TH97I+Qem2cK#i&B 9993:E52 9996:twk 10004:nUh
|Turquia|63|7263:%4g]U!otl 9874:DZ??qqiQZ 9878:xUyJlF,/EwmFra#SF99;hrYRCFZ?9kQKYt{06(F3rU^[B 9894:e*G2qR-nV=t8Mo2 9901:t1^k}AK4WYErzntNO~5'X
|Estados Unidos|64|7266:M{* 7270:@Gyz~=h2. 7276:_%_ 7279:eF( 7281:h_h 7285:_XTwY6[1mvIV 7290:}{P 7299:KbR 8128:=c# 8130:;6] 8133:H97 8140:FYh 8142:Qft 8144:l)lL-D 8147:y-v 8151:+7w 8163:NE9 8166:(LyxZ# 8172:Avq3_] 10000:0d? 10010:l.q
|Estados Unidos|65|7267:?+~ 7269:-hX 7274:d'y 7280:.0R 7284:l1; 7289:r[b 7291:>yG 7300:<fj 8129:5,l 8132:Qt> 8135:}pP&#ybrS 8139:%t3 8141:.NU 8146:ez3 8149:F^ycK# 8152:w5? 8154:1;m 8156:TpZ 8158:l!}Us@>gW 8169:'U- 8171:{!e 8174:k)M 9975:~pn 9992:mNW 9994:oBP 9998:R~wSsd 10002:m4- 10006:rT~ 10009:%!; 10011:~tc
|Estados Unidos|66|7268:Y(% 7273:L)* 7282:!8g 8131:~pq 8134:&AY 8138:B[D 8143:{<[ 8162:[zU 8175:hA*
|Estados Unidos|67|7275:+X@
|Estados Unidos|68|7283:p~& 7296:>C*j9} 8148:,cw 8153:YG{ 8157:H05 8161:Fbf 8164:?3,C4O 9976:'wT 9987:E.h 10005:ayj
|França|13|7305:396XD]%z96+'H-j 9101:}L}E0m5Qe]6&zShqw{!Zb 9109:4Epwe{e'e2Y4Y{[6>]hfYXNlIV@FqGcd-^Mc~~lYdd[!4Uu-~]9aefH'Grs!'[9<A[rljIZpsZ[7)uSKgMg]{dR6+K_g<?rjx4~vChj~kK.-tExP5;ERzgRbT0iHmRD/hxk;XyQ]5^v(edI.W5fA<g
|China|69|7310:#KCBSt 7351:cO= 8950:_d7LPiI6wCK;[Nh3iCtAILXQ#cY 8960:cuu{?^6+->gjE[ve?_-*>48m^Sc?]{hDz(j}n&Nb*H
|Espanha|70|7312:'xUiSq(^koR0 7317:s=?}ZN 9049:.'e 9051:~Cx%2ggov&p< 9058:EEJe+2 9063:KNeC?aG,EC1)Xd!!yD 9070:DymbmTeDbzn3}St 9076:h]c 9079:s_qdK9 9082:h;m;iY
|Espanha|71|7316:I{a 9050:!H= 9057:yKm 9060:N32L/W#1R 9075:ncO 9084:hIl
|Itália|72|7319:'NWl)QkI*ri<WyY~Dou&8 7352:VPg>2R 9271:=%)r2Q9's?0<%dxP65{bg/gb!v_H]~KfT82G^LpmRSkq7Xy%LCeELrXy% 9291:RzKj/fES[>X7QwvvY?&[u?NQ 9300:j)Jc^,e.YD)-ZUB 9307:8-wICh~3CijE@;!,{sK2u//FB]X4^g9@baZ%8E&6c#F';/@7]vF#[sm8>f5qhGGodm.IB>u=4lw1W@?]7V>#ROxc_Jmv^
|Portugal|73|7326:Be6Ucf>@Ig-R?Z];#zx{sPLP,nt 9697:j9BJr_tb[d7zP]e
|Canadá|10|7335:MS~f'skql?CT 8708:ac_ 8716:;v? 8720:Ol( 8725:NHZO'v 8733:me? 8739:kRo 8746:'eV 8751:s]V4<H 8767:8;Q 8770:U;l.fX 8782:{x@ 8799:u(L 8809:i;R 8813:?(e 8815:Dz] 8820:S&? 8823:KEr 8827:Hdbzc% 8844:Y+P 8862:6v#d8? 8868:(T) 8873:xvA 8890:2b+ 8895:/bC 8897:PAC 8900:jtv[83 8911:2OB 8914:5M23if 8920:+7y 8931:^7shUn 8936:7m#
|Canadá|74|7339:Ps& 8710:k*c 8715:H+~ 8723:bS2{9V 8735:{9V 8738:7NX 8759:j[# 8772:n-5 8785:?9s 8788:TeG 8834:Dk* 8837:%_6 8843:Pb< 8847:A&/ 8851:%X,yN6 8858:7Zosz!R%& 8864:eg< 8867:{v? 8869:g7;&rg 8876:=jm 8883:RU> 8886:S7) 8899:ifR 8903:Jbq 8924:t'g 8933:tY{ 8939:bRu 8943:9&s
|Argentina|75|7340:Y%v 7342:,Tqq%@.tG 7368:[vT=o9GY@%V#fFS;Rmam8H^9I-5nXQ~%K.swg~/ANzGXf 7385:vsF>IU7YkMmQ?3,d{%QY.USE 7394:u{q_zjU=^-1q 7547:,yk.>=o2+k'QX+7{.]mZ*8gP 7556:lva 7567:TL+lCMVwo9jK,6Tj*&rJ'*zE6.*;SM_]cee_ 7580:h%VcwJ 7633:8^T 7665:B=0 7671:Ifd 7675:d/_ 8188:-WJLZ%BT)=?>58&Vlo~BS}153SY9{IuDc3.Z5C5@J0Yl<]MxHT*gKy^RYDgO-#El1]V}(i_@GL'cPt}L2JGKu8COnXMXQMUdQtWW[f*KtgD/Lfx^8.LTQguZ^88YN8 8231:j})c.qmdD;?ran}nMyZd7>_CG^H_{e)8>%M5SxPWRy5o[sR'thGL-U=Bvle#SeFk&h0gN%6f/}uFJw 8315:jsHv&)j-q 8356:d;C 8610:Jh6f%V 9973:*-)
|Paraguai|76|7398:>HVdTFVRxvsJ]G~=+,d,JV%JnQ7IGVy+3eoVee_Rfb9sJ 7555:=%R 7563:jsd_nYX2-5PI 7674:JsU 7676:,bL 9977:];JpC~
|México|77|7462:*S( 7474:lm~ 7479:%YP 7487:#yW 7508:g1] 7608:j*& 7990:+el 8013:EI( 8018:hLY 8034:YWB 8043:Zd7 8046:=W2 8049:D]b 8053:}Lz 8061:@Ba 8064:Kko 8068:Wyp5{(TxPL9jUDy 8083:9Z( 8089:qC_ 8091:i'{ 8099:P;HMs# 8103:F;B 9593:!K_
|México|78|7473:cqQ 8001:@Va 8011:/SS 8063:ule 8073:8vo 8088:/HM
|Chile|79|7587:*k>?pdjsd;9t~c7t]<WJHA7O 7596:BI1!~[-vsMGe 7601:pPu8='-hnQt9?koGUR 8301:P~=owqKOQ!V3r2E_cn9Zo&+nV{< 8311:sr')8s0R[tI<
|Chile|80|7595:Hcn
|Chile|81|7600:j.T 8310:q7T 8360:+-z
|Porto Rico|41|7950:Z1U+2yxTL!/@3[[E6F~}j{rdQiq<?#Kjd>_CQE5;tpoNphJ~ 10003:u(Z
|Nicarágua|82|7980:FD!%@jXd!Q_WgMor40u9#HbC 8474:%#HzQ;fPd^71e8UC*> 8481:'[cEXxvgzKe5qI)G/p79VDsBeWku<r^FB/(VZd7SY6&vlSV]2[<
|México|83|7988:J+, 7999:P+; 8022:R>pOkV 8027:11n 8038:#)S 8092:A,} 8097:[Zo 8108:rfeF?m 8113:]i#
|Iraque|84|8114:[Zo
|Honduras|85|8115:2H#HzeJCA+H-3@C9f> 8328:o&Q 8446:doZG52RHN7WnZ-,hnUy;@XPG'x+8RMeSK)r*_]cbVD,M@-tBiUDT.DF{2px}TMu 9207:nAs 9209:!a%]2b/5+@/;lGJ
|Guatemala|86|8122:F8]Jr_,#MR1e%};j9} 8329:x8o 8423:}t;%Nae239EIL03+9D=@D/n<th-wv{&y^-@Zcr<H1t{j4Opm1bZ9{u19r;4Iy^NyH@Z.J 9199:+vKjJ&6O8
|Estados Unidos|87|8155:4W( 8170:zd8
|El Salvador|88|8181:+VaCSl.D+9mp0%1Ind~3U 8407:6cYe.raR%=sDG*Fm_+c^os[T9N*F]&i;h?3,OqE{c5gmSX'N
|República Dominicana|89|8257:,;(O9>daP,~!/@%V-%?GRpPu6,@ 8383:SQ+++Aw.ll,<XtP.9?G-DU1,}0b>1n,[2kvrE*G 8397:h^{cLnT{6l=g*xvWX0QyN 8405:&&Ez]& 9038:y3g 9980:Ojq
|Cuba|90|8266:lub 8992:akYvR{!9~#^R0hIn1&iqvEa] 9001:delrI6J-<^/{vOb2Ps+HI
|Costa Rica|91|8267:LHEJ8BTR%E)n]X<i{b}Wudy3j9} 8363:IfdU,^%0Y70^%3o(yd7h/USg4<1vZY],wI1ye<wo7@1eFpWO,v}Y8Ao4002b 8988:cm8j9} 8991:uSx
|Panamá|92|8318:9*~aR1y8/{#Fy;ec8vpPu8oYB=0Wft 8331:dg[Y+%eSHn1?~^vhoKMT3wg_-j>>CcE!6zTnh<qMz75Uo2NczNL4<C6,@=au&VqPxTza>dt,ai6
|Bahrain|93|8359:QmT 8665:?b+
|Austrália|94|8522:x?'AI0 8536:~&X
|Argélia|95|8539:+.SU9{-_KBz0}VY!662g4v]v+u%TzpW[f!G/CW)/CEJ].3t>{2}eKbVD58h0JsMb0b&y%=h>
|Armênia|96|8607:{~l
|Angola|97|8608:g1m
|Antígua e Barbuda|98|8639:zql
|Azerbaijão|99|8649:Hc=
|Botsuana|100|8652:Yl5zIOWvV+ZwsQ#NQ{(ZYLZ?zl>2V^
|Barbados|101|8662:EmZ
|Brunei|102|8663:o!U
|Gâmbia|103|8664:}oU
|Burundi|104|8666:1JV
|Benin|105|8667:0dK
|Bósnia|106|8669:=]<
|Bangladesh|107|8696:eM/on]
|Belarus|108|8698:{C? 8700:<Q;
|Rússia|109|8699:S]e
|Letônia|110|8702:.S^
|Lituânia|111|8703:SbK
|Estônia|112|8704:dMd
|Belize|113|8705:Ut7
|Canadá|114|8706:?gT179 8709:ZqZ 8712:DWl 8717:Rfy 8732:.Ke 8741:]9; 8743:'Xz>Cy 8753:6d( 8755:Ax{ 8761:D4!,ks 8766:LM{ 8780:^~6 8790:QCg 8810:m9j<_63/x 8817:<Q= 8822:dMY 8824:[^RY2_ 8832:u)7 8841:2@h 8861:9fT 8877:;h*sw! 8880:ts9 8893:}!Y 8898:I3B 8921:Es^ 8925:][O 8938:iwY 8942:>hb
|Canadá|115|8711:/p@ 8714:H@w 8779:KTo 8787:Vh} 8789:+7P 8808:<Pt 8830:Z}U 8853:;/U 8922:Hj( 8928:,a~ 8940:yo7
|Canadá|116|8713:[hR 8786:gcu 8800:SI& 8807:W}g 8831:2Bu 8839:r/p 8865:0'x 8875:MjI 8889:YG/ 8913:qc= 8919:qcV 8935:@Wr
|Canadá|117|8773:-2m 8829:u/% 8840:NOB 8904:d2p 8941:m/k
|Canadá|118|8783:Vtl 8849:z1L 8854:XK]
|Canadá|119|8934:-bB
|Chade|120|8944:[~qPZ*RK}
|República Centro-Africana|121|8947:uq7
|Congo|122|8948:Hx/Okk
|China|123|8959:j#R
|Camarões|124|8976:1bgD%QT3(
|Cazaquistão|125|8982:7Uv=U* 8985:rawAxeO5_
|Quirguistão|126|8984:NxX
|Cabo Verde|127|9008:FMX 9990:3-l
|Chipre|128|9009:ydd/0(G]/!NN
|República Tcheca|129|9013:s-A%<1+ac
|Dominica|130|9036:5nZ00<
|Etiópia|131|9085:{'%
|Guiana Francesa|132|9086:*.*
|Fiji|133|9099:*#wXdJ
|Granada|134|9159:+k_
|Geórgia|135|9160:9QW
|Gana|136|9161:L9d
|Gibraltar|137|9162:2%1
|Groenlândia|138|9164:FCpSHa 9169:t*F
|Guiné|139|9170:vyF
|Gabão|140|9171:%WB1fi^Uq
|Guiné Equatorial|141|9174:E~. 9989:dR.
|Guiné-Bissau|142|9202:<gX
|Guiana|143|9203:n_[
|Haiti|144|9206:oq~
|Burkina Faso|145|9226:P]t
|Irã|146|9227:Q[Y]y?oVHYdY6uhRiDe6LG4^@{?
|Nigéria|141|9250:)UE?s03,F[xk]D,
|Islândia|147|9256:?#'}mwK8}
|Indonésia|148|9259:-6h
|Indonésia|149|9261:Ru< 9265:7XM
|Costa do Marfim|25|9338:S>F
|Jordânia|150|9339:Mm5 9341:s@q
|Quênia|151|9460:>y*Hh/L!N 9464:9fX5aI 9467:%/mSP9j,T3U#Yq<EcG{3'ab)LW5HppO]AnwU#KIk/6nrR
|Kosovo|47|9482:%Lu
|Camboja|152|9483:/c5
|Coreia do Norte|153|9484:Teo
|Laos|154|9513:AiV
|Líbano|155|9514:o6f
|Santa Lúcia|156|9515:oJD%(N
|São Vicente e Granadinas|157|9517:7}8
|Libéria|158|9518:&2t
|Eslovênia|159|9519:M3[?A-Nf#
|Somália|160|9522:Fc(pmgpiC1Np
|Lesoto|161|9528:^s5
|Líbia|162|9547:A4Od_5
|Madagascar|163|9549:Y3w1!'<Ye
|Macedônia do Norte|164|9552:X)cd%s
|Guadalupe|165|9556:[l!
|Mongólia|166|9557:c!7
|Mali|167|9561:LDA
|Martinica|168|9578:wkn
|Mauritânia|169|9579:%65H+x
|Macau|170|9581:i#0
|Maldivas|171|9582:sMT
|Malaui|172|9583:y9G
|Moçambique|173|9596:ki,vqx
|Albânia|174|9598:u,8
|Nova Caledônia|175|9599:SzZ
|Papua-Nova Guiné|176|9600:7vX
|Namíbia|177|9601:ds<igG2cQ
|Nepal|178|9658:^&h
|Níger|141|9659:Q6i5%jOE=
|Omã|179|9666:4VW[a.c>z?!'s5^
|Moldávia|180|9671:}>=
|Paquistão|181|9672:)sW_]hIM2xxd3Qw
|Polinésia Francesa|182|9678:pdW
|Filipinas|183|9679:(G5-%/ATC)]+
|Polônia|184|9683:jyALe{Fm[aY2<Vr@L03<YmPs
|Portugal|185|9695:pFG+Sh
|Catar|186|9707:N)1
|Reunião|187|9708:G2M
|Croácia|188|9709:>r/'i75o0m7VTI}CWZ!hb
|Rússia|189|9723:fEj 9741:^dJ
|Rússia|190|9724:JPt 9733:>s=
|Rússia|191|9726:%x< 9732:ocY
|Rússia|192|9727:J)! 9730:w@=
|Rússia|193|9729:1*! 9731:7U_
|Rússia|194|9734:;?UQYHQJ(
|Rússia|195|9747:1*>
|Turcomenistão|196|9748:0Ye
|Tadjiquistão|197|9749:IOm
|Uzbequistão|198|9750:_c]io~oiX
|Rússia|199|9757:pWO
|Ruanda|200|9758:)5J
|Seicheles|201|9788:rEM
|Sudão|202|9789:H[N
|Serra Leoa|203|9814:#j_
|Ilhas Salomão|204|9820:'@-
|Essuatíni|205|9828:bkI
|Trinidad e Tobago|206|9834:Ymv=2L
|Togo|207|9836:me%v*y
|Montenegro|208|9839:)H?TK#
|Tanzânia|209|9841:[rC([MW&7?ZZhs^g.7@0cR]nxef7E(ef!J3Z#alYga.Iqk<])&>pKu
|Tonga|210|9859:).PhH*&d_
|Tunísia|211|9862:yyYu_pR3>t6iotljMOQT7f4aG'paodC'<G^D
|Uganda|212|9931:Nneqr&*}V-WW
|Ilhas Virgens|41|9935:4dVr<0 9995:tk_
|Vietnã|213|9952:dM@qYH4V)
|Iêmen|214|9955:%KfHH#3L=gXj5>aBUV
|Zâmbia|215|9961:b%r5XH<Aj
|Samoa Americana|216|9964:VqL
|Samoa|217|9965:I'J
|República Democrática do Congo|218|9966:BxH
|Zimbábue|219|9967:DziMU<g1;],q8MlM-U
|Ilhas Turcas e Caicos|220|10007:)'x
|Ilhas Malvinas|221|10008:l)O`;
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
