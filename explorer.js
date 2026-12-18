/* OpenMath — the Mandelbrot / Julia explorer's page wiring (its buttons, panels and ladder rungs 1–39 on index.html). Step 51: moved out of index.html into its own file so Chrome streams and compiles its 340 KB off the main thread; it loads as a classic blocking script right after /mandel.js and before /rule.js, so the order of the boots is unchanged. */
window.OpenMathMandel.afterPaint((function(){var M=window.OpenMathMandel,$=function(i){return document.getElementById(i)},zn=$('zoomNum'),co=$('coord'),lim=$('limit'),jb=$('juliaBtn'),jl=$('juliaLbl'),aim=$('aim'),note=$('juliaNote'),cv=$('mandel');
function fmt(z){return z<1e4?(z<10?z.toFixed(z<1?2:1).replace(/\.0$/,''):M.group(z)):z.toExponential(1).replace('e+','e')}
function cplx(a,b,d){return a.toFixed(d)+(b<0?' − ':' + ')+Math.abs(b).toFixed(d)+'i'}
var JL={en:['Julia here','Mandelbrot'],zh:['呢點嘅 Julia','返 Mandelbrot']};
var mdB=$('mdBtn'),mR39=$('mRung39'),mR39B=$('mRung39Btn'),mbti=$('mBothIntro'),mbtcp=document.querySelectorAll('#mBothCopyPick .fly'),mbtp=document.querySelectorAll('#mBothPick .fly'),mbtd=document.querySelectorAll('#mBothDec .fly'),mbtw=$('mBothWait'),mbts=$('mBothSay'),mbtg=$('mBothG'),mbtpl=$('mBothPlot'),mbtr=$('mBothReveal'),mbta=$('mBothAll'),mbtab=$('mBothAllBody'),mbtsm=$('mBothSum'),mR38=$('mRung38'),mR38B=$('mRung38Btn'),mlmi=$('mLimitIntro'),mlmcp=document.querySelectorAll('#mLimitCopyPick .fly'),mlmp=document.querySelectorAll('#mLimitPick .fly'),mlmd=document.querySelectorAll('#mLimitDec .fly'),mlmw=$('mLimitWait'),mlms=$('mLimitSay'),mlmg=$('mLimitG'),mlmpl=$('mLimitPlot'),mlmr=$('mLimitReveal'),mlma=$('mLimitAll'),mlmb=$('mLimitBody'),mlmab=$('mLimitAllBody'),mlmsm=$('mLimitSum'),mR37=$('mRung37'),mR37B=$('mRung37Btn'),mrli=$('mRulerIntro'),mrlcp=document.querySelectorAll('#mRulerCopyPick .fly'),mrlp=document.querySelectorAll('#mRulerPick .fly'),mrld=document.querySelectorAll('#mRulerDec .fly'),mrlw=$('mRulerWait'),mrls=$('mRulerSay'),mrlg=$('mRulerG'),mrlpl=$('mRulerPlot'),mrlr=$('mRulerReveal'),mrla=$('mRulerAll'),mrlb=$('mRulerBody'),mrlsm=$('mRulerSum'),mR36=$('mRung36'),mR36B=$('mRung36Btn'),mepi=$('mEpsIntro'),mepcp=document.querySelectorAll('#mEpsCopyPick .fly'),mepp=document.querySelectorAll('#mEpsPick .fly'),mepd=document.querySelectorAll('#mEpsDec .fly'),mepw=$('mEpsWait'),meps=$('mEpsSay'),mepg=$('mEpsG'),meppl=$('mEpsPlot'),mepr=$('mEpsReveal'),mepa=$('mEpsAll'),mepb=$('mEpsBody'),mepsm=$('mEpsSum'),mR35=$('mRung35'),mR35B=$('mRung35Btn'),mewi=$('mEtaIntro'),mewcp=document.querySelectorAll('#mEtaCopyPick .fly'),mewp=document.querySelectorAll('#mEtaPick .fly'),mewd=document.querySelectorAll('#mEtaDec .fly'),meww=$('mEtaWait'),mews=$('mEtaSay'),mewg=$('mEtaG'),mewpl=$('mEtaPlot'),mewr=$('mEtaReveal'),mewa=$('mEtaAll'),mewb=$('mEtaBody'),mewsm=$('mEtaSum'),mR34=$('mRung34'),mR34B=$('mRung34Btn'),mfoi=$('mFourthIntro'),mfocp=document.querySelectorAll('#mFourthCopyPick .fly'),mfop=document.querySelectorAll('#mFourthPick .fly'),mfod=document.querySelectorAll('#mFourthDec .fly'),mfow=$('mFourthWait'),mfos=$('mFourthSay'),mfog=$('mFourthG'),mfopl=$('mFourthPlot'),mfor=$('mFourthReveal'),mfoa=$('mFourthAll'),mfob=$('mFourthBody'),mfosm=$('mFourthSum'),mR33=$('mRung33'),mR33B=$('mRung33Btn'),msvi=$('mSolvedIntro'),msvcp=document.querySelectorAll('#mSolvedCopyPick .fly'),msvp=document.querySelectorAll('#mSolvedPick .fly'),msvd=document.querySelectorAll('#mSolvedDec .fly'),msvw=$('mSolvedWait'),msvs=$('mSolvedSay'),msvg=$('mSolvedG'),msvpl=$('mSolvedPlot'),msvr=$('mSolvedReveal'),msva=$('mSolvedAll'),msvb=$('mSolvedBody'),msvsm=$('mSolvedSum'),mR32=$('mRung32'),mR32B=$('mRung32Btn'),mfri=$('mFinerIntro'),mfrcp=document.querySelectorAll('#mFinerCopyPick .fly'),mfrp=document.querySelectorAll('#mFinerPick .fly'),mfrd=document.querySelectorAll('#mFinerDec .fly'),mfrw=$('mFinerWait'),mfrs=$('mFinerSay'),mfrg=$('mFinerG'),mfrpl=$('mFinerPlot'),mfrr=$('mFinerReveal'),mfra=$('mFinerAll'),mfrb=$('mFinerBody'),mfrsm=$('mFinerSum'),mR31=$('mRung31'),mR31B=$('mRung31Btn'),mcvi=$('mCurveIntro'),mcvcp=document.querySelectorAll('#mCurveCopyPick .fly'),mcvp=document.querySelectorAll('#mCurvePick .fly'),mcvd=document.querySelectorAll('#mCurveDec .fly'),mcvw=$('mCurveWait'),mcvs=$('mCurveSay'),mcvg=$('mCurveG'),mcvpl=$('mCurvePlot'),mcvr=$('mCurveReveal'),mcva=$('mCurveAll'),mcvb=$('mCurveBody'),mcvsm=$('mCurveSum'),mR30=$('mRung30'),mR30B=$('mRung30Btn'),msgi=$('mSignIntro'),msgcp=document.querySelectorAll('#mSignCopyPick .fly'),msgp=document.querySelectorAll('#mSignPick .fly'),msgd=document.querySelectorAll('#mSignDec .fly'),msgw=$('mSignWait'),msgs=$('mSignSay'),msgg=$('mSignG'),msgpl=$('mSignPlot'),msgr=$('mSignReveal'),msga=$('mSignAll'),msgb=$('mSignBody'),msgsm=$('mSignSum'),mR29=$('mRung29'),mR29B=$('mRung29Btn'),mlvi=$('mLeaveIntro'),mlvcp=document.querySelectorAll('#mLeaveCopyPick .fly'),mlvp=document.querySelectorAll('#mLeavePick .fly'),mlvd=document.querySelectorAll('#mLeaveDec .fly'),mlvw=$('mLeaveWait'),mlvs=$('mLeaveSay'),mlvg=$('mLeaveG'),mlvpl=$('mLeavePlot'),mlvr=$('mLeaveReveal'),mlva=$('mLeaveAll'),mlvb=$('mLeaveBody'),mlvsm=$('mLeaveSum'),mR28=$('mRung28'),mR28B=$('mRung28Btn'),mfni=$('mFineIntro'),mfncp=document.querySelectorAll('#mFineCopyPick .fly'),mfnp=document.querySelectorAll('#mFinePick .fly'),mfnd=document.querySelectorAll('#mFineDec .fly'),mfnw=$('mFineWait'),mfns=$('mFineSay'),mfng=$('mFineG'),mfnpl=$('mFinePlot'),mfnr=$('mFineReveal'),mfna=$('mFineAll'),mfnb=$('mFineBody'),mfnsm=$('mFineSum'),mR27=$('mRung27'),mR27B=$('mRung27Btn'),mwhi=$('mWholeIntro'),mwhcp=document.querySelectorAll('#mWholeCopyPick .fly'),mwhp=document.querySelectorAll('#mWholePick .fly'),mwhd=document.querySelectorAll('#mWholeDec .fly'),mwhw=$('mWholeWait'),mwhs=$('mWholeSay'),mwhg=$('mWholeG'),mwhpl=$('mWholePlot'),mwhr=$('mWholeReveal'),mwha=$('mWholeAll'),mwhb=$('mWholeBody'),mwhsm=$('mWholeSum'),mR26=$('mRung26'),mR26B=$('mRung26Btn'),mpei=$('mPastIntro'),mpecp=document.querySelectorAll('#mPastCopyPick .fly'),mpep=document.querySelectorAll('#mPastPick .fly'),mped=document.querySelectorAll('#mPastDec .fly'),mpew=$('mPastWait'),mpes=$('mPastSay'),mpeg=$('mPastG'),mpepl=$('mPastPlot'),mper=$('mPastReveal'),mpea=$('mPastAll'),mpeb=$('mPastBody'),mpesm=$('mPastSum'),mR25=$('mRung25'),mR25B=$('mRung25Btn'),mthi=$('mThirdIntro'),mthcp=document.querySelectorAll('#mThirdCopyPick .fly'),mthp=document.querySelectorAll('#mThirdPick .fly'),mthd=document.querySelectorAll('#mThirdDec .fly'),mthw=$('mThirdWait'),mths=$('mThirdSay'),mthg=$('mThirdG'),mthpl=$('mThirdPlot'),mthr=$('mThirdReveal'),mtha=$('mThirdAll'),mthb=$('mThirdBody'),mthsm=$('mThirdSum'),mR24=$('mRung24'),mR24B=$('mRung24Btn'),mrci=$('mReachIntro'),mrccp=document.querySelectorAll('#mReachCopyPick .fly'),mrcp=document.querySelectorAll('#mReachPick .fly'),mrcd=document.querySelectorAll('#mReachDec .fly'),mrcw=$('mReachWait'),mrcs=$('mReachSay'),mrcg=$('mReachG'),mrcpl=$('mReachPlot'),mrcr=$('mReachReveal'),mrca=$('mReachAll'),mrcb=$('mReachBody'),mrcsm=$('mReachSum'),mR23=$('mRung23'),mR23B=$('mRung23Btn'),msci=$('mSecondIntro'),msccp=document.querySelectorAll('#mSecondCopyPick .fly'),mscp=document.querySelectorAll('#mSecondPick .fly'),mscd=document.querySelectorAll('#mSecondDec .fly'),mscw=$('mSecondWait'),mscs=$('mSecondSay'),mscg=$('mSecondG'),mscpl=$('mSecondPlot'),mscr=$('mSecondReveal'),msca=$('mSecondAll'),mscb=$('mSecondBody'),mscsm=$('mSecondSum'),mR22=$('mRung22'),mR22B=$('mRung22Btn'),msti=$('mStartIntro'),mstcp=document.querySelectorAll('#mStartCopyPick .fly'),mstp=document.querySelectorAll('#mStartPick .fly'),mstd=document.querySelectorAll('#mStartDec .fly'),mstw=$('mStartWait'),msts=$('mStartSay'),mstg=$('mStartG'),mstpl=$('mStartPlot'),mstr=$('mStartReveal'),msta=$('mStartAll'),mstb=$('mStartBody'),mstsm=$('mStartSum'),mR21=$('mRung21'),mR21B=$('mRung21Btn'),mlgi=$('mLogIntro'),mlgcp=document.querySelectorAll('#mLogCopyPick .fly'),mlgp=document.querySelectorAll('#mLogPick .fly'),mlgd=document.querySelectorAll('#mLogDec .fly'),mlgw=$('mLogWait'),mlgs=$('mLogSay'),mlgg=$('mLogG'),mlgpl=$('mLogPlot'),mlgr=$('mLogReveal'),mlga=$('mLogAll'),mlgb=$('mLogBody'),mlgsm=$('mLogSum'),mR20=$('mRung20'),mR20B=$('mRung20Btn'),mwdi=$('mDieIntro'),mwdcp=document.querySelectorAll('#mDieCopyPick .fly'),mwdp=document.querySelectorAll('#mDiePick .fly'),mwdd=document.querySelectorAll('#mDieDec .fly'),mwdw=$('mDieWait'),mwds=$('mDieSay'),mwdg=$('mDieG'),mwdpl=$('mDiePlot'),mwdr=$('mDieReveal'),mLD=$('mLadder'),mR1=$('mRung1'),mR2=$('mRung2'),mR1B=$('mRung1Btn'),mR2B=$('mRung2Btn'),mhb=$('mHopBody'),mhi=$('mHopIntro'),mvd=$('mVerdict'),mhm=$('mHopMore'),mhml=$('mHopMoreLbl'),mhl=$('mHopLess'),mha=$('mHopAll'),msb=$('mSpinBody'),mss=$('mSpinSay'),msm=$('mSpinMore'),msml=$('mSpinMoreLbl'),msl=$('mSpinLess'),mR3=$('mRung3'),mR3B=$('mRung3Btn'),mbi=$('mBandIntro'),mbs=$('mBandSay'),mbc=$('mBands'),mbt=$('mBandTicks'),mbb=$('mBandBtn'),mR4=$('mRung4'),mR4B=$('mRung4Btn'),mli=$('mLoopIntro'),mls=$('mLoopSay'),mlk=$('mLoopKey'),mnb=$('mNightBtn'),mR5=$('mRung5'),mR5B=$('mRung5Btn'),msi=$('mSpokeIntro'),mks=$('mSpokeSay'),mab=$('mArmsBtn'),mfl=document.querySelectorAll('#mFly .fly'),mR6=$('mRung6'),mR6B=$('mRung6Btn'),mfi=$('mFareyIntro'),mfb=$('mFindBtn'),mfs=$('mFareySay'),mgu=$('mGuess'),mfas=$('mFArmsSay'),mfar=$('mFArmsRow'),mfab=$('mFArmsBtn'),mal=$('mAgainLbl'),mag=$('mAgain'),mR7=$('mRung7'),mR7B=$('mRung7Btn'),mbi7=$('mBobIntro'),mbs7=$('mBobSay'),mbg7=$('mBGuess'),mpar=document.querySelectorAll('#mParent .fly'),mkid=document.querySelectorAll('#mKid .fly'),mR8=$('mRung8'),mR8B=$('mRung8Btn'),mji=$('mJbIntro'),mjs=$('mJbSay'),mjg=$('mJGuess'),mjo=$('mJbOpen'),mjol=$('mJbOpenLbl'),mjp=document.querySelectorAll('#mJbPick .fly'),mR9=$('mRung9'),mR9B=$('mRung9Btn'),mri=$('mRayIntro'),mrs=$('mRaySay'),mro=$('mRayOpen'),mrol=$('mRayOpenLbl'),mrh=$('mRayHops'),mrq1=$('mRayQ1'),mrg1=$('mRayG1'),mrq2=$('mRayQ2'),mrg2=$('mRayG2'),mrv=$('mRayReveal'),mrt=$('mRayTab'),mrb=$('mRayBody'),mrp=document.querySelectorAll('#mRayPick .fly'),mR10=$('mRung10'),mR10B=$('mRung10Btn'),mwi=$('mWakeIntro'),mws=$('mWakeSay'),mwg=$('mWakeG'),mwr=$('mWakeReveal'),mwp=document.querySelectorAll('#mWakePick .fly'),mR11=$('mRung11'),mR11B=$('mRung11Btn'),mai=$('mLandIntro'),mas=$('mLandSay'),mag11=$('mLandG'),mar=$('mLandReveal'),mabr=$('mLandBinRow'),mab11=$('mLandBin'),map11=document.querySelectorAll('#mLandPick .fly'),mast=document.querySelectorAll('#mLandStep button'),mR12=$('mRung12'),mR12B=$('mRung12Btn'),mpi=$('mPairIntro'),mps=$('mPairSay'),mpg=$('mPairG'),mpr=$('mPairReveal'),mpbr=$('mPairBinRow'),mpb=$('mPairBin'),mpp=document.querySelectorAll('#mPairPick .fly'),mpst=document.querySelectorAll('#mPairStep button'),mR13=$('mRung13'),mR13B=$('mRung13Btn'),mci=$('mCopyIntro'),mcs=$('mCopySay'),mcg=$('mCopyG'),mcr=$('mCopyReveal'),mcbr=$('mCopyBinRow'),mcb=$('mCopyBin'),mcp=document.querySelectorAll('#mCopyPick .fly'),mtp=document.querySelectorAll('#mTunePick .fly'),mR14=$('mRung14'),mR14B=$('mRung14Btn'),mki=$('mTipIntro'),mkS=$('mTipSay'),mkg=$('mTipG'),mkr=$('mTipReveal'),mkbr=$('mTipBinRow'),mkb=$('mTipBin'),mkcp=document.querySelectorAll('#mTipCopyPick .fly'),mkp=document.querySelectorAll('#mTipPick .fly'),mR15=$('mRung15'),mR15B=$('mRung15Btn'),mfki=$('mForkIntro'),mfks=$('mForkSay'),mfkg=$('mForkG'),mfkr=$('mForkReveal'),mfkbr=$('mForkBinRow'),mfkb=$('mForkBin'),mfkcp=document.querySelectorAll('#mForkCopyPick .fly'),mfkp=document.querySelectorAll('#mForkPick .fly'),mR16=$('mRung16'),mR16B=$('mRung16Btn'),mami=$('mArmIntro'),mams=$('mArmSay'),mamg=$('mArmG'),mamr=$('mArmReveal'),mamcp=document.querySelectorAll('#mArmCopyPick .fly'),mamp=document.querySelectorAll('#mArmPick .fly'),mamsd=document.querySelectorAll('#mArmSide .fly'),mR17=$('mRung17'),mR17B=$('mRung17Btn'),mtwi=$('mTwinIntro'),mtws=$('mTwinSay'),mtwg=$('mTwinG'),mtwr=$('mTwinReveal'),mtwcp=document.querySelectorAll('#mTwinCopyPick .fly'),mtwp=document.querySelectorAll('#mTwinPick .fly'),mtwsd=document.querySelectorAll('#mTwinSide .fly'),mR18=$('mRung18'),mR18B=$('mRung18Btn'),mtni=$('mTurnIntro'),mtns=$('mTurnSay'),mtng=$('mTurnG'),mtnr=$('mTurnReveal'),mtncp=document.querySelectorAll('#mTurnCopyPick .fly'),mtnp=document.querySelectorAll('#mTurnPick .fly'),mtnsd=document.querySelectorAll('#mTurnSide .fly'),mtndp=document.querySelectorAll('#mTurnDepth .fly'),mR19=$('mRung19'),mR19B=$('mRung19Btn'),mwgi=$('mWigIntro'),mwgs=$('mWigSay'),mwgg=$('mWigG'),mwgr=$('mWigReveal'),mwgzb=$('mWigZoomBox'),mwgcp=document.querySelectorAll('#mWigCopyPick .fly'),mwgp=document.querySelectorAll('#mWigPick .fly'),mwgsd=document.querySelectorAll('#mWigSide .fly'),mwgz=document.querySelectorAll('#mWigZoom .fly');
// Step 76: a redraw writes only what changed. put and putHTML skip a write that would leave the element as it is (a guess redraws the whole rung: its intro, the table skeleton, all equal), so the browser re-parses and lays out only what the guess changed; a plot's width comes from plotW, the ladder's width a ResizeObserver last saw, never a geometry read between the panel's writes.
function put(el,en,zh){var t=window.__zh?zh:en;if(el.dataset.en===en&&el.dataset.zh===zh&&el.textContent===t)return;el.dataset.en=en;el.dataset.zh=zh;el.textContent=t;}
function putHTML(el,s){if(el._h===s)return;el._h=s;el.innerHTML=s;}
// Step 77: a 12-row table fills one row at a time (each row lands from the worker on its own); putHTML of the whole body re-parsed
// and laid out all 12 rows for each (rung 32 at 4x: 11 layouts, 1,942 dirty objects in the fill). putRows swaps in only the rows
// whose markup changed; the first draw, a changed row count, or a row that does not parse to exactly one <tr> writes it whole.
function putRows(tb,rows){var s=rows.join(''),o=tb._r,t=null,i;if(tb._h===s)return;
if(!o||!tb.rows||o.length!==rows.length||tb.rows.length!==rows.length){putHTML(tb,s);tb._r=rows.slice();return;}
for(i=0;i<rows.length;i++)if(o[i]!==rows[i]){t=t||document.createElement('tbody');t.innerHTML=rows[i];
if(t.childNodes.length!==1||t.rows.length!==1){tb._h=null;putHTML(tb,s);tb._r=rows.slice();return;}
tb.replaceChild(t.firstChild,tb.rows[i]);o[i]=rows[i];}
tb._h=s;}
var ladW=0;try{new ResizeObserver(function(es){var w=es[es.length-1].contentRect.width;if(w>0)ladW=w;}).observe(mLD);}catch(e){}
function plotW(el){return ladW||el.clientWidth;}
// Step 79: a box a guess reveals (rungs 22–39: the plot, the reveal line, the 12-row table) has three states: 0 not shown
// (hidden), 1 drawn but not shown (data-pre="1": out of flow, visibility hidden, so no space, no pixels and nothing in the
// accessibility tree, yet laid out), 2 shown. Before the guess the rung asks preLater for a second render in an idle task
// (pre: the boxes drawn with what the page already holds, no worker asked), so the guess's frame only restyles and paints.
function shown(el,s){el.hidden=!s;var p=s===1;if(el._pre!==p){el._pre=p;el.setAttribute('data-pre',p?'1':'0');}}
var preFn=null,preNow=false;
function preLater(md,fn){var q=!preFn;preFn=[md,fn];if(!q)return;var run=function(){var f=preFn,L=ex.ladder();preFn=null;if(!f||!L||L.md!==f[0])return;preNow=true;try{f[1](L,true);}finally{preNow=false;}mLD.offsetWidth;};if(window.requestIdleCallback)window.requestIdleCallback(run,{timeout:1000});else M.afterPaint(run);}
function sb(n){return String(n).split('').map(function(d){return '₀₁₂₃₄₅₆₇₈₉'[+d];}).join('');}
function cz(p){return cplx(p[0],p[1],3);}
function ln(r){return r<1e4?r.toFixed(3):r.toExponential(2);}
var lastL={md:0};
function mLadder(L){lastL=L;var d=L.md;mdB.setAttribute('aria-expanded',String(!!d));mLD.hidden=!d;if(!d)return;
mR1.hidden=d!==1;mR2.hidden=d!==2;mR3.hidden=d!==3;mR4.hidden=d!==4;mR5.hidden=d!==5;mR6.hidden=d!==6;mR6B.setAttribute('aria-pressed',String(d===6));mR7.hidden=d!==7;mR7B.setAttribute('aria-pressed',String(d===7));mR8.hidden=d!==8;mR8B.setAttribute('aria-pressed',String(d===8));mR9.hidden=d!==9;mR9B.setAttribute('aria-pressed',String(d===9));mR10.hidden=d!==10;mR10B.setAttribute('aria-pressed',String(d===10));mR11.hidden=d!==11;mR11B.setAttribute('aria-pressed',String(d===11));mR12.hidden=d!==12;mR12B.setAttribute('aria-pressed',String(d===12));mR13.hidden=d!==13;mR13B.setAttribute('aria-pressed',String(d===13));mR14.hidden=d!==14;mR14B.setAttribute('aria-pressed',String(d===14));mR15.hidden=d!==15;mR15B.setAttribute('aria-pressed',String(d===15));mR16.hidden=d!==16;mR16B.setAttribute('aria-pressed',String(d===16));mR17.hidden=d!==17;mR17B.setAttribute('aria-pressed',String(d===17));mR18.hidden=d!==18;mR18B.setAttribute('aria-pressed',String(d===18));mR19.hidden=d!==19;mR19B.setAttribute('aria-pressed',String(d===19));mR20.hidden=d!==20;mR20B.setAttribute('aria-pressed',String(d===20));mR21.hidden=d!==21;mR21B.setAttribute('aria-pressed',String(d===21));mR22.hidden=d!==22;mR22B.setAttribute('aria-pressed',String(d===22));mR23.hidden=d!==23;mR23B.setAttribute('aria-pressed',String(d===23));mR24.hidden=d!==24;mR24B.setAttribute('aria-pressed',String(d===24));mR25.hidden=d!==25;mR25B.setAttribute('aria-pressed',String(d===25));mR26.hidden=d!==26;mR26B.setAttribute('aria-pressed',String(d===26));mR27.hidden=d!==27;mR27B.setAttribute('aria-pressed',String(d===27));mR28.hidden=d!==28;mR28B.setAttribute('aria-pressed',String(d===28));mR29.hidden=d!==29;mR29B.setAttribute('aria-pressed',String(d===29));mR30.hidden=d!==30;mR30B.setAttribute('aria-pressed',String(d===30));mR31.hidden=d!==31;mR31B.setAttribute('aria-pressed',String(d===31));mR32.hidden=d!==32;mR32B.setAttribute('aria-pressed',String(d===32));mR33.hidden=d!==33;mR33B.setAttribute('aria-pressed',String(d===33));mR34.hidden=d!==34;mR34B.setAttribute('aria-pressed',String(d===34));mR35.hidden=d!==35;mR35B.setAttribute('aria-pressed',String(d===35));mR36.hidden=d!==36;mR36B.setAttribute('aria-pressed',String(d===36));mR37.hidden=d!==37;mR37B.setAttribute('aria-pressed',String(d===37));mR38.hidden=d!==38;mR38B.setAttribute('aria-pressed',String(d===38));mR39.hidden=d!==39;mR39B.setAttribute('aria-pressed',String(d===39));mR5B.setAttribute('aria-pressed',String(d===5));mR1B.setAttribute('aria-pressed',String(d===1));mR2B.setAttribute('aria-pressed',String(d===2));mR3B.setAttribute('aria-pressed',String(d===3));mR4B.setAttribute('aria-pressed',String(d===4));
if(d===3){bands(L);return;}
if(d===4){loops(L);return;}
if(d===5){spokes(L);return;}
if(d===6){between(L);return;}
if(d===7){bobs(L);return;}
if(d===8){jbs(L);return;}
if(d===9){rays(L);return;}
if(d===10){wakes(L);return;}
if(d===11){lands(L);return;}
if(d===12){pairs(L);return;}
if(d===13){copies(L);return;}
if(d===14){tips(L);return;}
if(d===15){forks(L);return;}
if(d===16){arms(L);return;}
if(d===17){twins(L);return;}
if(d===18){turns(L);return;}
if(d===19){wiggles(L);return;}
if(d===20){rates(L);return;}
if(d===21){logs(L);return;}
if(d===22){starts(L);return;}
if(d===23){seconds(L);return;}
if(d===24){reaches(L);return;}
if(d===25){thirds(L);return;}
if(d===26){pasts(L);return;}
if(d===27){wholes(L);return;}
if(d===28){fines(L);return;}
if(d===29){leaves(L);return;}
if(d===30){signs(L);return;}
if(d===31){curves(L);return;}
if(d===32){finers(L);return;}
if(d===33){solveds(L);return;}
if(d===34){fourths(L);return;}
if(d===35){etas(L);return;}
if(d===36){epss(L);return;}
if(d===37){rulers(L);return;}
if(d===38){limits(L);return;}
if(d===39){boths(L);return;}
var out=L.escaped>=0&&L.k>=L.escaped,end=L.k>=L.maxK;
if(d===1){put(mhi,L.j?'Julia rule: start at z = the point you picked (the ring), keep c = '+cz(L.c)+' fixed, and hop: z → z² + c. Each dot is one hop.':'Start at z = 0, let c = the point you picked (the ring), and hop: z → z² + c. Each dot is one hop.',L.j?'Julia 規則：由 z = 你揀嗰點（個圈）開始，c = '+cz(L.c)+' 固定唔郁，然後跳：z → z² + c。每一粒點係跳一下。':'由 z = 0 開始，c = 你揀嗰點（個圈），然後跳：z → z² + c。每一粒點係跳一下。');
var from=Math.max(0,L.k-9),h=from>0?'<tr><td>…</td><td class="z"></td><td></td></tr>':'';
for(var i=from;i<=L.k;i++){var p=L.pts[i],r=Math.hypot(p[0],p[1]);h+='<tr'+(i===L.k?' class="now"':'')+'><td>z'+sb(i)+'</td><td class="z">'+cz(p)+'</td><td'+(r>2?' class="x"':'')+'>'+ln(r)+(r>2?' &gt; 2':'')+'</td></tr>';}
mhb.innerHTML=h;
if(out){var re=Math.hypot(L.pts[L.escaped][0],L.pts[L.escaped][1]).toFixed(2);put(mvd,'Hop '+L.escaped+': |z| = '+re+', past 2 — from here it flies off forever. '+(L.j?'This starting z is outside the Julia set':'This c is outside the set')+': its colour counts how many hops it took.','第 '+L.escaped+' 跳：|z| = '+re+'，過咗 2 — 由呢度開始佢會永遠飛走。'+(L.j?'呢個起點 z 喺 Julia 集合外面':'呢個 c 喺集合外面')+'：佢嘅顏色就係數佢跳咗幾多下先走甩。');}
else if(end&&L.loop)put(mvd,L.maxK+' hops and |z| never passed 2: it settled into a loop of '+L.loop+' (it repeats every '+L.loop+' hop'+(L.loop>1?'s':'')+'). Inside — the dark part.',L.maxK+' 跳都未過 2：佢定咗落一個 '+L.loop+' 點嘅循環（每 '+L.loop+' 跳重複一次）。喺入面 — 即係黑色嗰部分。');
else if(end)put(mvd,L.maxK+' hops and |z| never passed 2, but no loop yet: it wanders. Near the edge a point can take thousands of hops to decide.',L.maxK+' 跳都未過 2，但仲未定落循環：佢喺度遊蕩。近邊嘅點可以要幾千跳先決定到。');
else if(L.k>=30&&L.loop)put(mvd,'|z| is still under 2 after '+L.k+' hops. See the dots come back to the same places? It is settling into a loop of '+L.loop+'.','跳咗 '+L.k+' 下，|z| 仲細過 2。見唔見啲點返嚟同一啲位？佢慢慢定落一個 '+L.loop+' 點嘅循環。');
else put(mvd,'|z| is still under 2 after '+L.k+' hop'+(L.k>1?'s':'')+'. One more?','跳咗 '+L.k+' 下，|z| 仲細過 2。再跳一下？');
put(mhml,out||end?'Start over':'One more hop',out||end?'由頭嚟過':'再跳一下');mhl.disabled=L.k<=1;mha.disabled=out||end;}
else{var S=L.spin,z=L.pts[L.k],a=S.a.toFixed(1),a2=S.a2.toFixed(1);
msb.innerHTML='<tr><td>z'+sb(L.k)+' = '+cz(z)+'</td><td>'+ln(S.r)+'</td><td>'+a+'°</td></tr><tr class="now"><td>z² = '+cz([S.sx,S.sy])+'</td><td>'+ln(S.r)+'² = '+ln(S.r2)+'</td><td>2 × '+a+'° = '+a2+'°</td></tr><tr><td class="x">z² + c = '+cz(L.next)+'</td><td>'+ln(Math.hypot(L.next[0],L.next[1]))+'</td><td></td></tr>';
var big=S.r>1;put(mss,'Spin: the angle doubles, '+a+'° → '+a2+'°'+(2*S.a>=360?' (past a full turn, so it wraps round)':'')+'. Length '+(big?'over 1 grows':'under 1 shrinks')+': '+ln(S.r)+' → '+ln(S.r2)+'. Slide: + c = '+cz(L.c)+' moves it to z'+sb(L.k+1)+'.','轉：角度加倍，'+a+'° → '+a2+'°'+(2*S.a>=360?'（過咗一個圈，所以繞返轉頭）':'')+'。長度'+(big?'大過 1 會變長':'細過 1 會變短')+'：'+ln(S.r)+' → '+ln(S.r2)+'。推：+ c = '+cz(L.c)+'，推去 z'+sb(L.k+1)+'。');
put(msml,out||end?'Start over':'One more hop',out||end?'由頭嚟過':'再跳一下');msl.disabled=L.k<=(L.j?0:1);}}
// Rung 3: which hop decides the colour, and the palette as a strip of whole hops.
function rgb(c){return 'rgb('+c.join(',')+')';}
function bands(L){var b=L.band,G=L.legend,sw='<span class="sw" style="background:'+rgb(L.rgb)+'"></span>';
put(mbi,L.j?'Every colour outside a Julia set is a count. Start at z = the point you picked (the ring), keep c = '+cz(L.c)+' fixed, and hop z → z² + c until |z| passes 2. How many hops it took picks the colour.':'Every colour outside the set is a count. Start at z = 0, let c = the point you picked (the ring), and hop z → z² + c until |z| passes 2. How many hops it took picks the colour.',L.j?'Julia 集合外面每一種顏色都係一個數。由 z = 你揀嗰點（個圈）開始，c = '+cz(L.c)+' 固定唔郁，一直跳 z → z² + c，跳到 |z| 過 2 為止。跳咗幾多下，就揀咗咩色。':'集合外面每一種顏色都係一個數。由 z = 0 開始，c = 你揀嗰點（個圈），一直跳 z → z² + c，跳到 |z| 過 2 為止。跳咗幾多下，就揀咗咩色。');
if(b>=0)put(mbs,'Escaped at hop '+b+' → this band','第 '+b+' 跳走甩 → 呢條色帶');
else put(mbs,'Still under 2 after '+L.maxIter+' hops → night (inside)','跳咗 '+L.maxIter+' 下仲未過 2 → 黑夜（入面）');
mbs.insertAdjacentHTML('beforeend',' '+sw);
var r=mbc.getBoundingClientRect(),dp=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*dp)),h=Math.max(1,Math.round(r.height*dp)),N=G.nMax+1,g=mbc.getContext('2d');
mbc.width=w;mbc.height=h;
for(var n=0;n<N;n++){g.fillStyle=rgb(M.colour(n));g.fillRect(Math.floor(n*w/N),0,Math.ceil(w/N)+1,h);}
if(b>=0){var x0=b*w/N,x1=(b+1)*w/N,cw=Math.max(x1-x0,6*dp),cx=(x0+x1)/2;g.lineWidth=3*dp;g.strokeStyle='#0b0b10';g.strokeRect(cx-cw/2,1.5*dp,cw,h-3*dp);g.lineWidth=1.5*dp;g.strokeStyle='#f2f0ea';g.strokeRect(cx-cw/2,1.5*dp,cw,h-3*dp);}
var t=G.ticks.filter(function(v){return b<0||Math.abs(v-b)/N>0.07;}).map(function(v){return '<span style="left:'+((v+0.5)/N*100)+'%">'+v+'</span>';}).join('');
if(b>=0)t+='<span class="me" style="left:'+((b+0.5)/N*100)+'%">▲ '+b+'</span>';
mbt.innerHTML=t;mbb.setAttribute('aria-pressed',String(!!L.banded));}
// Rung 4: the loop the picked point settles into, and the loop-length key (Colour the night's palette).
function loops(L){var p=L.loop,sw='<span class="sw" style="background:'+rgb(L.rgb)+'"></span>';
put(mli,L.j?'Inside a Julia set the hops never get away: they settle. Start at z = the point you picked (the ring), keep c = '+cz(L.c)+' fixed, and hop z → z² + c. After a while z goes round the same few points for ever: a loop. For this c, every start inside falls into the same loop.':'Inside the set the hops never get away: they settle. Start at z = 0, let c = the point you picked (the ring), and hop z → z² + c. After a while z goes round the same few points for ever: a loop. Every dark bulb has its own loop length.',L.j?'喺 Julia 集合入面，跳極都走唔甩：佢會定落嚟。由 z = 你揀嗰點（個圈）開始，c = '+cz(L.c)+' 固定唔郁，一直跳 z → z² + c。跳一陣之後，z 就永遠喺同幾點之間兜圈：一個循環。呢個 c 入面每個起點都會跌入同一個循環。':'喺集合入面，跳極都走唔甩：佢會定落嚟。由 z = 0 開始，c = 你揀嗰點（個圈），一直跳 z → z² + c。跳一陣之後，z 就永遠喺同幾點之間兜圈：一個循環。每個黑色泡泡都有自己嘅循環長度。');
if(p>0)put(mls,'Settles into a loop of '+p+' → '+(L.j?'every start inside this Julia set falls into it':p===1?'the big heart (loop 1)':'a loop-'+p+' bulb'),'定落一個 '+p+' 點嘅循環 → '+(L.j?'呢個 Julia 集合入面每個起點都跌入佢':p===1?'中間大個心形（循環 1）':'一個循環 '+p+' 嘅泡泡'));
else if(L.escaped>=0)put(mls,'Passes |z| = 2 at hop '+L.escaped+' → outside: no loop (the night side is inside)','第 '+L.escaped+' 跳過咗 |z| = 2 → 喺外面：冇循環（黑夜喺入面）');
else put(mls,'Still wandering after 6000 hops → on the edge: stays night','跳咗 6000 下仲喺度遊蕩 → 喺邊上：仍然係黑夜');
mls.insertAdjacentHTML('beforeend',' '+sw);
var h='';for(var n=1;n<=8;n++)h+='<li'+(p>0&&(p-1)%8+1===n?' class="me"':'')+'><i style="background:'+rgb(M.nightColour(n))+'"></i>'+n+'</li>';
mlk.innerHTML=h+'<li><i style="background:'+rgb(M.nightColour(0))+';box-shadow:inset 0 0 0 1px #5a5866"></i>'+(window.__zh?'未定':'unsettled')+'</li>';
mnb.setAttribute('aria-pressed',String(!!L.night));}
// Rung 5: which bulb on the heart the picked point is in, how far round (p/q), and its arms.
function spokes(L){var B=L.bulb,p=L.loop,arms=!!L.armsOn;
put(msi,'Every bulb on the big heart grows an antenna, and the antenna splits into arms at one point (the dashed ring). Fly to a bulb, count the arms, then compare with its loop.','大心形上面每個泡泡都生一條觸鬚，觸鬚喺一點度分叉（虛線圈）。飛去一個泡泡，數吓有幾多條分叉，再同佢嘅循環比吓。');
for(var i=0;i<mfl.length;i++)mfl[i].setAttribute('aria-pressed',String(!!B&&+mfl[i].dataset.q===B.q&&M.SPOKES.some(function(s){return s[0]===B.p&&s[1]===B.q;})));
if(L.j)put(mks,'Spokes live on the Mandelbrot set. Fly to a bulb to go back.','觸鬚喺 Mandelbrot 集合度。飛去一個泡泡就返轉頭。');
else if(B){var f=B.p+'/'+B.q;
if(arms)put(mks,B.q+' arms: the same '+B.q+' as its loop, '+f+' of the way round the heart.',B.q+' 條分叉：同佢嘅循環一樣係 '+B.q+'，喺心形 '+f+' 嘅位置。');
else put(mks,'This bulb loops '+B.q+' and sits '+f+' of the way round the heart. How many arms meet at the ring? Count them.','呢個泡泡循環 '+B.q+'，喺心形 '+f+' 嘅位置。個圈度有幾多條分叉？數吓。');}
else if(p===1)put(mks,'The big heart itself (loop 1): it has no antenna of its own, but its bulbs do. Fly to one.','呢度係大心形本身（循環 1）：佢自己冇觸鬚，佢嘅泡泡先有。飛去一個睇吓。');
else if(p>1)put(mks,'Loop '+p+', but this bulb sits on another bulb, not on the heart. Fly to a bulb on the heart.','循環 '+p+'，不過呢個泡泡生喺另一個泡泡上面，唔係喺心形上面。飛去心形上面嘅泡泡。');
else if(L.escaped>=0)put(mks,'Outside (passes |z| = 2 at hop '+L.escaped+'). Fly to a bulb, or tap inside one.','喺外面（第 '+L.escaped+' 跳過咗 |z| = 2）。飛去一個泡泡，或者撳入面。');
else put(mks,'On an edge: the hops never settle. Tap inside a bulb.','喺邊上：跳極都定唔落。撳入一個泡泡度。');
mab.setAttribute('aria-pressed',String(arms));mab.disabled=!B;}
// Rung 6: bulbs in between — two neighbours, find the biggest between, guess its loop, count its arms, go again.
function fr(p,q){return p+'/'+q;}
function lbl(en,zh){return '<span data-en="'+en+'" data-zh="'+zh+'">'+(window.__zh?zh:en)+'</span>';}
function between(L){var F=L.farey,f=F.pair,a=fr(f[0],f[1]),b=fr(f[2],f[3]),m=F.m,Q=F.mq[1],P=F.mq[0],g=F.guess;
put(mfi,'Rung 5: bulb p/q loops q. Now take two neighbouring bulbs on the heart, '+a+' (loop '+f[1]+') and '+b+' (loop '+f[3]+'). Lots of smaller bulbs sit between them. Which one is the biggest, and what is its loop?','第 5 級：泡泡 p/q 循環 q。而家揀心形上面兩個隔籬嘅泡泡，'+a+'（循環 '+f[1]+'）同 '+b+'（循環 '+f[3]+'）。佢哋中間有好多細啲嘅泡泡。邊個最大？佢嘅循環係幾多？');
var showFind=F.j||!F.found;mfb.parentNode.hidden=!showFind;mgu.hidden=F.j||!F.found;
var done=!F.j&&F.found&&!!g;mfas.hidden=!done;mfar.hidden=!done||!m.junction;mal.hidden=!done;mag.hidden=!done;
if(F.j)put(mfs,'Bulbs in between live on the Mandelbrot set. Find the biggest between to go back.','中間嘅泡泡喺 Mandelbrot 集合度。撳「搵中間最大嗰個」就返轉頭。');
else if(!F.found)put(mfs,'Between '+a+' and '+b+': find the biggest bulb, then guess its loop.','喺 '+a+' 同 '+b+' 之間：搵最大嗰個泡泡，再估佢嘅循環。');
else if(!g)put(mfs,'The amber ring: the biggest bulb between '+a+' and '+b+'. Guess its loop:','黃色虛線圈：'+a+' 同 '+b+' 之間最大嘅泡泡。估吓佢嘅循環：');
else{var ok=g===Q,eq=Q+' = '+f[1]+' + '+f[3],tops=f[0]+' + '+f[2],bots=f[1]+' + '+f[3];
put(mfs,(ok?'Right: loop ':'Not '+g+': loop ')+eq+'. It sits '+fr(P,Q)+' of the way round the heart: add the tops ('+tops+'), add the bottoms ('+bots+').',(ok?'啱：循環 ':'唔係 '+g+'：循環 ')+eq+'。佢喺心形 '+fr(P,Q)+' 嘅位置：上面加上面（'+tops+'），下面加下面（'+bots+'）。');}
if(F.found&&!F.j){mgu.innerHTML=F.choices.map(function(n){var me=g===n,right=n===Q,cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+n+'" aria-pressed="'+(!!g&&right)+'"'+(g?' disabled':'')+'>'+lbl('Loop '+n,'循環 '+n)+'</button>';}).join('');}
if(done){var arms=!!L.armsOn;
if(!m.junction)put(mfas,'Its antenna splits into '+Q+' arms: too fine to count on this screen, but rung 5\'s rule holds (loop '+Q+', '+Q+' arms).','佢條觸鬚分 '+Q+' 條叉：喺呢個螢幕太幼數唔到，不過第 5 級嘅規則照樣成立（循環 '+Q+'，'+Q+' 條分叉）。');
else if(arms)put(mfas,m.arms+' arms at the ring: the same '+Q+' as its loop.','個圈度有 '+m.arms+' 條分叉：同佢嘅循環一樣係 '+Q+'。');
else put(mfas,'How many arms meet at its ring (the small dashed circle)? Count them, then number them.','佢個圈度（細虛線圈）有幾多條分叉？數吓，再編號對答案。');
mfab.setAttribute('aria-pressed',String(arms));
mag.innerHTML=F.next.map(function(n){if(!n)return '';var t=fr(n[0],n[1])+' · '+fr(n[2],n[3]);return '<button type="button" class="again" data-f="'+n.join('.')+'">'+lbl('Between '+t,'去 '+t+' 中間')+'</button>';}).join('')+(f.join('.')!==M.FAREY_START.join('.')?'<button type="button" class="again" data-f="'+M.FAREY_START.join('.')+'">'+lbl('Start over: 1/2 · 1/3','由頭嚟過：1/2 · 1/3')+'</button>':'');
if(!F.next[0]&&!F.next[1])mag.insertAdjacentHTML('afterbegin','<p class="flyl">'+lbl('Deepest here: the next bulbs are too small to see.','呢度係最深：再落去嘅泡泡細到睇唔到。')+'</p>');}}
// Rung 7: bulbs on bulbs — pick a parent, fly to a bulb on it, guess its loop: the parent's loop × the child's bottom.
function bobs(L){var B=L.bob,q=B.q,b=B.b,n=q*b,g=B.guess,pf=fr(B.p,q),i;
put(mbi7,'Rungs 5 and 6 lived on the big heart (loop 1). But every bulb is a small heart of its own, with its own ring of smaller bulbs. Pick a parent bulb, then fly to a bulb on it: bulb 1/b sits 1/b of the way round its parent.','第 5、6 級都喺大心形（循環 1）上面。不過每個泡泡本身都係一個細心形，有自己一圈更細嘅泡泡。揀一個母泡泡，再飛去佢上面嘅一個泡泡：泡泡 1/b 就喺母泡泡 1/b 嘅位置。');
for(i=0;i<mpar.length;i++)mpar[i].setAttribute('aria-pressed',String(!B.j&&+mpar[i].dataset.p===B.p&&+mpar[i].dataset.q===q));
for(i=0;i<mkid.length;i++){mkid[i].setAttribute('aria-pressed',String(!B.j&&B.flown&&+mkid[i].dataset.b===b));mkid[i].setAttribute('aria-label',(window.__zh?'飛去 '+pf+' 泡泡上面嘅 1/':'Fly to the 1/')+mkid[i].dataset.b+(window.__zh?' 泡泡':' bulb on the '+pf+' bulb'));}
mbg7.hidden=B.j||!B.flown;
if(B.j)put(mbs7,'Bulbs on bulbs live on the Mandelbrot set. Pick a parent to go back.','泡泡上面嘅泡泡喺 Mandelbrot 集合度。揀一個母泡泡就返轉頭。');
else if(!B.flown)put(mbs7,'The '+pf+' bulb loops '+q+'. The white dots: where its own bulbs 1/2, 1/3, 1/4 and 1/5 touch it. Fly to one and guess its loop.',pf+' 泡泡循環 '+q+'。白點：佢自己嘅泡泡 1/2、1/3、1/4 同 1/5 貼住佢嘅位置。飛去其中一個，估吓佢嘅循環。');
else if(!g)put(mbs7,'The amber ring: the 1/'+b+' bulb on the '+pf+' bulb (loop '+q+'). Guess its loop:','黃色虛線圈：'+pf+' 泡泡（循環 '+q+'）上面嘅 1/'+b+' 泡泡。估吓佢嘅循環：');
else{var ok=g===n;put(mbs7,(ok?'Right: loop ':'Not '+g+': loop ')+n+' = '+q+' × '+b+'. Its parent loops '+q+'; it sits 1/'+b+' of the way round the parent, so z goes round the parent\'s loop '+b+' times before it repeats. Loops multiply: try another bulb, or the other parent.',(ok?'啱：循環 ':'唔係 '+g+'：循環 ')+n+' = '+q+' × '+b+'。佢個母泡泡循環 '+q+'；佢喺母泡泡 1/'+b+' 嘅位置，所以 z 要行母泡泡個循環 '+b+' 圈先會重複。循環會相乘：試吓另一個泡泡，或者另一個母泡泡。');}
if(B.flown&&!B.j)mbg7.innerHTML=B.choices.map(function(c){var me=g===c,right=c===n,cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+c+'" aria-pressed="'+(!!g&&right)+'"'+(g?' disabled':'')+'>'+lbl('Loop '+c,'循環 '+c)+'</button>';}).join('');}
// Rung 8: each bulb's Julia set — pick a bulb, open its Julia set, guess how many pieces meet at the pinch.
function jname(B,zh){var f=fr(B.p,B.q);return B.b?(zh?f+' 泡泡上面嘅 1/'+B.b+' 泡泡':'the 1/'+B.b+' bulb on the '+f+' bulb'):(zh?f+' 泡泡':'the '+f+' bulb');}
function jnick(B,zh){return B.b?'':B.q===2?(zh?'（叫做 basilica）':' (the basilica)'):B.q===3?(zh?'（Douady 兔仔）':' (the Douady rabbit)'):'';}
function jbs(L){var J=L.jb,B=J.B,g=J.guess,a=B.pieces,n=B.loop,np=B.pinches.length,i;
put(mji,'Every bulb has its own Julia set. Pick a bulb, open its Julia set (c held still at the bulb\'s centre), and look where its pieces pinch together.','每個泡泡都有自己嘅 Julia 集合。揀一個泡泡，打開佢嘅 Julia 集合（c 固定喺泡泡嘅中心），睇吓佢啲塊喺邊度夾埋一齊。');
for(i=0;i<mjp.length;i++){var d=mjp[i].dataset;mjp[i].setAttribute('aria-pressed',String(+d.p===J.m.p&&+d.q===J.m.q&&(+d.b||0)===(J.m.b||0)&&(J.picked||J.open)));}
put(mjol,J.open?'Back to the Mandelbrot set':'Open its Julia set',J.open?'返去 Mandelbrot 集合':'打開佢嘅 Julia 集合');
mjg.hidden=!J.open;
var en=jname(B,false),zh=jname(B,true);
if(J.j&&!J.open)put(mjs,'This Julia set is not one of the bulbs here. Pick a bulb, or open its Julia set.','呢個 Julia 集合唔係呢度嘅泡泡。揀一個泡泡，或者打開佢嘅 Julia 集合。');
else if(!J.open)put(mjs,'The amber ring: '+en+jnick(B,false)+', loop '+n+'. Open its Julia set: c = its centre, '+cz(B.c)+'.','黃色虛線圈：'+zh+jnick(B,true)+'，循環 '+n+'。打開佢嘅 Julia 集合：c = 佢嘅中心，'+cz(B.c)+'。');
else if(!g)put(mjs,'The Julia set of '+en+jnick(B,false)+'. Amber dots: the loop z settles into ('+n+' points). White ring'+(np>1?'s: the pinches':': the pinch')+', where pieces of the set touch. How many pieces meet at '+(np>1?'each':'the')+' pinch?',zh+jnick(B,true)+'嘅 Julia 集合。黃點：z 定落嘅循環（'+n+' 點）。白圈：夾位，集合啲塊喺度掂埋。'+(np>1?'每個':'個')+'夾位有幾多塊夾埋？');
else{var ok=g===a,pre=ok?'Right: ':'Not '+g+': ',prz=ok?'啱：':'唔係 '+g+'：';
if(!B.b)put(mjs,pre+a+' pieces meet at the pinch, the same '+a+' as its loop. One loop point sits in each piece, and each hop moves z to the next piece, '+fr(B.p,B.q)+' of the way round the pinch, just as the bulb sits '+fr(B.p,B.q)+' of the way round the heart.'+(B.q===3?' The rabbit: 3 ears at every pinch.':''),prz+'夾位有 '+a+' 塊夾埋，同佢嘅循環一樣係 '+a+'。每塊入面有循環嘅一點，每跳一下 z 就去下一塊，繞住夾位轉 '+fr(B.p,B.q)+' 個圈，正如泡泡喺心形 '+fr(B.p,B.q)+' 嘅位置。'+(B.q===3?'兔仔：每個夾位 3 隻耳。':''));
else put(mjs,pre+a+' pieces meet at each pinch, and there are '+np+' pinches (the parent\'s old loop of '+np+'), '+a+' loop points round each: '+np+' × '+a+' = '+n+', the bulb\'s loop. Loops multiply in the Julia set too.',prz+'每個夾位有 '+a+' 塊夾埋，而夾位有 '+np+' 個（母泡泡原本嗰個 '+np+' 點循環），每個夾位周圍有 '+a+' 點循環：'+np+' × '+a+' = '+n+'，就係泡泡嘅循環。喺 Julia 集合入面，循環一樣會相乘。');}
if(J.open)mjg.innerHTML=J.choices.map(function(c){var me=g===c,right=c===a,cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+c+'" aria-pressed="'+(!!g&&right)+'"'+(g?' disabled':'')+'>'+lbl(c+' pieces',c+' 塊')+'</button>';}).join('');}
// Rung 9: rays — pick a bulb, open its Julia set with its rays, hop (every angle doubles), two questions, then the binary blocks.
function rnick(q,zh){return q===2?(zh?'basilica':'the basilica'):q===3?(zh?'兔仔':'the rabbit'):'';}
function rays(L){var Y=L.ray,R=Y.R,N=R.N,q=R.q,i,a=Y.ans,Q=Y.quiz;
put(mri,'Every point outside a Julia set has an angle, seen from far away. A ray is all the points with one angle. Open a bulb\'s Julia set: its rays come in from outside and land on the pinch, one between each two pieces.','Julia 集合外面每一點都有一個角度，喺好遠嗰度睇。射線就係同一個角度嘅所有點。打開一個泡泡嘅 Julia 集合：佢啲射線由外面入嚟，落喺夾位，每兩塊之間一條。');
for(i=0;i<mrp.length;i++){var d=mrp[i].dataset;mrp[i].setAttribute('aria-pressed',String(+d.p===Y.m.p&&+d.q===Y.m.q&&(Y.picked||Y.open)));}
put(mrol,Y.open?'Back to the Mandelbrot set':'Open its Julia set',Y.open?'返去 Mandelbrot 集合':'打開佢嘅 Julia 集合');
mrh.hidden=!Y.open;mrq1.hidden=mrg1.hidden=!Y.open;mrq2.hidden=mrg2.hidden=!Y.open||!a[0];mrv.hidden=mrt.hidden=!Y.open||!a[1];
var f=fr(R.p,R.q),nk=rnick(q,false),nz=rnick(q,true),list=R.ks.map(function(k){return k+'/'+N;}).join(', '),fk=R.ks[Y.follow];
if(Y.j&&!Y.open){put(mrs,'This Julia set is not one of the bulbs here. Pick a bulb, or open its Julia set.','呢個 Julia 集合唔係呢度嘅泡泡。揀一個泡泡，或者打開佢嘅 Julia 集合。');return;}
if(!Y.open){put(mrs,'The amber ring: the '+f+' bulb'+(nk?' ('+nk+')':'')+'. Open its Julia set to see the '+q+' rays that land on its pinch.','黃色虛線圈：'+f+' 泡泡'+(nz?'（'+nz+'）':'')+'。打開佢嘅 Julia 集合，睇吓落喺夾位嘅 '+q+' 條射線。');return;}
var chain=[R.ks[0]],k=R.ks[0];for(i=0;i<Y.h;i++){k=(2*k)%N;chain.push(k);}
var ce=chain.map(function(k){return k+'/'+N;}).join(' → ');
put(mrs,'The '+q+' rays of '+f+(nk?' ('+nk+')':'')+': '+list+', all landing on the pinch (the white ring). Amber: the ray you follow, '+fk+'/'+N+(Y.h?', after '+Y.h+' hop'+(Y.h>1?'s':'')+': '+ce+(Y.h%q===0?'. Back where it started: '+q+' hops, the loop.':'. Each hop moves it '+f+' of the way round the pinch.'):'. One more hop doubles its angle.'),f+' 泡泡'+(nz?'（'+nz+'）':'')+'嘅 '+q+' 條射線：'+list+'，全部落喺夾位（白圈）。黃色：你跟住嗰條，'+fk+'/'+N+(Y.h?'，跳咗 '+Y.h+' 下：'+ce+(Y.h%q===0?'。返到起點：'+q+' 跳，就係個循環。':'。每跳一下佢就繞住夾位轉 '+f+' 個圈。'):'。再跳一下，角度就加倍。'));
var k1=Q[0].k+'/'+N,k2=Q[1].k+'/'+N;
put(mrq1,'One hop doubles the angle. What is '+k1+' doubled?','跳一下，角度加倍。'+k1+' 加倍係幾多？');
put(mrq2,(a[0]===Q[0].ans?'Right: ':'Not '+a[0]+': ')+k1+' doubled is '+Q[0].ans+'. Now '+k2+' doubled? (A full turn is 1: past it, take 1 away.)',(a[0]===Q[0].ans?'啱：':'唔係 '+a[0]+'：')+k1+' 加倍係 '+Q[0].ans+'。噉 '+k2+' 加倍呢？（一個圈係 1：過咗就減 1。）');
function g(el,x,i){el.innerHTML=x.choices.map(function(c){var me=a[i]===c,right=c===x.ans,cls='guess'+(a[i]&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-i="'+i+'" data-f="'+c+'" aria-pressed="'+(!!a[i]&&right)+'"'+(a[i]?' disabled':'')+'>'+c+'</button>';}).join('');}
g(mrg1,Q[0],0);if(a[0])g(mrg2,Q[1],1);
if(a[1]){var two=2*Q[1].k,ok=a[1]===Q[1].ans;
put(mrv,(ok?'Right: ':a[1]===two+'/'+N?'Same angle, but past a full turn: ':'Not '+a[1]+': ')+k2+' doubled is '+two+'/'+N+' = 1 + '+Q[1].ans+', so '+Q[1].ans+': back on the first ray. The '+q+' rays only swap places. In binary each is one block of '+q+' digits repeating, and doubling moves the digits one place left:',(ok?'啱：':a[1]===two+'/'+N?'同一個角度，不過過咗一個圈：':'唔係 '+a[1]+'：')+k2+' 加倍係 '+two+'/'+N+' = 1 + '+Q[1].ans+'，即係 '+Q[1].ans+'：返到第一條射線。'+q+' 條射線只係調位。寫成二進制，每條都係一組 '+q+' 個數字不斷重複，加倍就係將數字向左移一格：');
mrb.innerHTML=R.ks.map(function(k,i){var b=R.bits[i],k2=(2*k)%N;return '<tr'+(i===Y.follow?' class="now"':'')+'><td>'+k+'/'+N+'</td><td class="bin">0.<b>'+b+'</b>'+b+'…</td><td>'+k2+'/'+N+' = 0.'+R.bits[R.ks.indexOf(k2)]+'…</td></tr>';}).join('');}}
// Rung 10: rays on the Mandelbrot set — pick a bulb, see its wake, tap the two of its q angles that land on its root.
function wakes(L){var K=L.wake,W=K.W,N=W.N,q=W.q,f=fr(W.p,W.q),i,s=K.sel,list=W.ks.map(function(k){return k+'/'+N;}).join(', '),a=W.k1+'/'+N,b=W.k2+'/'+N;
put(mwi,'The Mandelbrot set has rays too: every c outside it has an angle, seen from far away. Two rays come in and land on each bulb\'s root, where it touches the heart. Between them lies the whole bulb, antenna and all: its wake (the bright part; outside it is dimmed).','Mandelbrot 集合都有射線：集合外面每一點 c 喺好遠嗰度睇都有一個角度。每個泡泡都有兩條射線入嚟，落喺泡泡嘅根，即係佢貼住心形嗰點。兩條之間就係成個泡泡連埋觸鬚：佢嘅尾流（光嗰片；外面調暗咗）。');
for(i=0;i<mwp.length;i++){var d=mwp[i].dataset;mwp[i].setAttribute('aria-pressed',String(+d.p===K.m.p&&+d.q===K.m.q&&K.picked));}
mwg.hidden=K.j;mwr.hidden=K.j||!K.done;
if(K.j){put(mws,'This is a Julia set. Pick a bulb to see its wake on the Mandelbrot set.','呢個係 Julia 集合。揀一個泡泡，睇吓佢喺 Mandelbrot 集合上面嘅尾流。');return;}
if(!K.done)put(mws,'The '+f+' bulb\'s two rays (amber) land on its root (the white dot). In its Julia set (rung 9) '+q+' rays land on the pinch: '+list+'. Which two land here? Tap two'+(s.length?': one more.':'.'),f+' 泡泡嘅兩條射線（黃色）落喺佢嘅根（白點）。喺佢嘅 Julia 集合（第 9 級）有 '+q+' 條射線落喺夾位：'+list+'。邊兩條落喺呢度？撳兩個'+(s.length?'：仲有一個。':'。'));
else put(mws,(K.right?'Right: ':'Not '+s.map(function(k){return k+'/'+N;}).join(' and ')+': ')+a+' and '+b+' land on the root of the '+f+' bulb.',(K.right?'啱：':'唔係 '+s.map(function(k){return k+'/'+N;}).join(' 同 ')+'：')+a+' 同 '+b+' 落喺 '+f+' 泡泡嘅根。');
mwg.innerHTML=W.ks.map(function(k){var me=s.indexOf(k)>=0,right=k===W.k1||k===W.k2,on=K.done?right:me,cls='guess'+(K.done&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-k="'+k+'" aria-pressed="'+on+'"'+(K.done||me?' disabled':'')+'>'+k+'/'+N+'</button>';}).join('');
if(K.done)put(mwr,'They are the two neighbours closest together: in the Julia set, the gap between them holds c itself. The wake between them is '+b+' − '+a+' = 1/'+N+' of a turn, 1/(2^'+q+' − 1). Every c in it has a Julia set with the same '+q+' rays ('+list+') on its pinch.','佢哋係最貼近嘅兩條隔籬射線：喺 Julia 集合入面，佢哋之間嘅空隙就係 c 自己所在。佢哋之間嘅尾流闊 '+b+' − '+a+' = 1/'+N+' 個圈，即係 1/(2^'+q+' − 1)。尾流入面每一個 c，佢嘅 Julia 集合都有同樣嗰 '+q+' 條射線（'+list+'）落喺夾位。');}
// Rung 11: where does a ray land? — pick or step an angle, see its ray land, guess bulb root or antenna tip, reveal the doubling chain.
function lands(L){var K=L.land,A=K.A,i,f=A.k+'/'+A.n,odd=A.n%2===1,chain=A.chain.map(function(c){return c[0]?c[0]+'/'+c[1]:'0';}).join(' → '),pt=cz(A.point.map(function(v){return Math.abs(v)<5e-4?0:v;}));
put(mai,'Every ray comes in from far out and lands somewhere on the set. Where? Look at the bottom of its angle: odd or even. Doubling the angle (one hop) tells you why.','每條射線都由好遠嗰度入嚟，落喺集合上面某一點。落喺邊？睇吓角度嘅分母：單數定雙數。將角度加倍（跳一下）就知點解。');
for(i=0;i<map11.length;i++){var d=map11[i].dataset;map11[i].setAttribute('aria-pressed',String(+d.k===K.m.k&&+d.n===K.m.n&&K.picked));}
[[K.prevK,0],[K.nextK,1],[K.prevN,2],[K.nextN,3]].forEach(function(x){var b=mast[x[1]],same=x[0].k===K.m.k&&x[0].n===K.m.n;b.disabled=K.j||same;b.setAttribute('aria-label',(window.__zh?'去 ':'Go to ')+x[0].k+'/'+x[0].n);});
mag11.hidden=K.j;mar.hidden=K.j||!K.guess;mabr.hidden=K.j||!K.guess;
if(K.j){put(mas,'This is a Julia set. Pick an angle to see where its ray lands on the Mandelbrot set.','呢個係 Julia 集合。揀一個角度，睇吓佢條射線落喺 Mandelbrot 集合邊度。');return;}
for(i=0;i<mag11.children.length;i++){var g=mag11.children[i],me=K.guess===g.dataset.g,right=g.dataset.g===A.kind;g.disabled=!!K.guess;g.setAttribute('aria-pressed',String(!!K.guess&&right));g.classList.toggle('miss',!!K.guess&&me&&!right);}
if(!K.guess){put(mas,'The ray of angle '+f+' (amber) comes in from far out and lands on the white dot. Its bottom, '+A.n+', is '+(odd?'odd':'even')+'. What is it landing on?','角度 '+f+' 嘅射線（黃色）由好遠嗰度入嚟，落喺白點。佢嘅分母 '+A.n+' 係'+(odd?'單數':'雙數')+'。佢落喺乜嘢上面？');mab11.innerHTML='';return;}
var ok=K.guess===A.kind;
put(mas,(ok?'Right: ':'Not '+(K.guess==='root'?'a root':'a tip')+': ')+f+' lands on '+(A.kind==='root'?'a root':'a tip')+'.',(ok?'啱：':'唔係'+(K.guess==='root'?'根':'尖')+'：')+f+' 落喺'+(A.kind==='root'?'根':'尖')+'。');
if(A.kind==='root'){var what=A.copy?['the cusp of a small copy of the whole set (its own heart, loop '+A.loop+')','成個集合一個細複製品嘅尖（佢自己嘅心形，循環 '+A.loop+'）']:A.parent===1?['the root of a bulb on the heart, loop '+A.loop,'心形上面一個泡泡嘅根，循環 '+A.loop]:['the root of a loop-'+A.loop+' bulb on a loop-'+A.parent+' one','一個循環 '+A.parent+' 上面嘅循環 '+A.loop+' 泡泡嘅根'];
put(mar,'Doubling: '+chain+'. Back after '+A.per+' doubling'+(A.per>1?'s':'')+', so it lands where a loop of '+A.per+' is born: '+what[0]+', at '+pt+'. Odd bottom: no head, the block repeats from the start.','加倍：'+chain+'。加倍 '+A.per+' 次返原位，所以佢落喺循環 '+A.per+' 出世嘅地方：'+what[1]+'，喺 '+pt+'。分母單數：冇頭，嗰組數字由頭開始重複。');}
else{var rs=A.rays.map(function(c){return c[0]+'/'+c[1];});
put(mar,'Doubling: '+chain+'. '+A.pre+' step'+(A.pre>1?'s':'')+' of head, then round in '+A.per+', never back to '+f+'. So it lands where 0\'s orbit does the same: after '+A.pre+' hop'+(A.pre>1?'s':'')+' of c it goes round in '+A.per+' and never settles, at c = '+pt+'. '+(rs.length>1?rs.length+' rays land there ('+rs.join(', ')+'): '+rs.length+' arms meet.':'Only this ray lands there: a tip.'),'加倍：'+chain+'。行 '+A.pre+' 步頭，然後每 '+A.per+' 步轉一個圈，永遠返唔到 '+f+'。所以佢落喺 0 嘅軌跡都係咁嘅地方：c 跳 '+A.pre+' 下之後每 '+A.per+' 下轉一個圈，永遠唔定，喺 c = '+pt+'。'+(rs.length>1?'有 '+rs.length+' 條射線落喺嗰度（'+rs.join('、')+'）：'+rs.length+' 條分叉喺度交匯。':'得呢一條射線落喺嗰度：一個尖。'));}
mab11.innerHTML=f+' = 0.'+(A.head?'<span class="head">'+A.head+'</span> ':'')+'<b>'+A.block+'</b> <b>'+A.block+'</b> <b>'+A.block+'</b>…';}
// Rung 12: which ray is its partner? — pick or step an odd-bottom angle, pick its partner, reveal both rays, the wake and the blocks.
function pairs(L){var K=L.pair,P=K.P,i,f=P.k+'/'+P.n,f2=P.k2+'/'+P.n2,lo=P.lo.join('/'),hi=P.hi.join('/'),wd=P.widthTop+'/'+P.D;
put(mpi,'Every root has two rays landing on it, never one, never three (except the heart\'s cusp, where 0 lands alone). Pick an angle with an odd bottom: its ray lands on a root. Which other ray lands there too?','每個根都有兩條射線落喺度，唔會得一條，亦唔會有三條（除咗心形嘅尖，得 0 自己落喺度）。揀一個分母單數嘅角度：佢條射線落喺一個根。仲有邊條射線都落喺嗰度？');
for(i=0;i<mpp.length;i++){var d=mpp[i].dataset;mpp[i].setAttribute('aria-pressed',String(+d.k===K.m.k&&+d.n===K.m.n&&K.picked));}
[[K.prevK,0],[K.nextK,1],[K.prevN,2],[K.nextN,3]].forEach(function(x){var b=mpst[x[1]],same=x[0].k===K.m.k&&x[0].n===K.m.n;b.disabled=K.j||same;b.setAttribute('aria-label',(window.__zh?'去 ':'Go to ')+x[0].k+'/'+x[0].n);});
mpg.hidden=K.j;mpr.hidden=K.j||!K.guess;mpbr.hidden=K.j||!K.guess;
if(K.j){put(mps,'This is a Julia set. Pick an angle to see its root and its partner on the Mandelbrot set.','呢個係 Julia 集合。揀一個角度，睇吓佢喺 Mandelbrot 集合上面嘅根同拍檔。');return;}
mpg.innerHTML=K.choices.map(function(c){var me=!!K.guess&&K.guess[0]===c[0]&&K.guess[1]===c[1],right=c[0]===P.k2&&c[1]===P.n2,cls='guess'+(K.guess&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-k="'+c[0]+'" data-n="'+c[1]+'" aria-pressed="'+(!!K.guess&&right)+'"'+(K.guess?' disabled':'')+'>'+c[0]+'/'+c[1]+'</button>';}).join('');
if(!K.guess){put(mps,'The ray of angle '+f+' (amber) lands on the white dot: the root of a loop-'+P.per+' '+(P.L.copy?'small copy':'bulb')+'. One more ray lands there, also back after '+P.per+' doublings. Which one?','角度 '+f+' 嘅射線（黃色）落喺白點：一個循環 '+P.per+' '+(P.L.copy?'細複製品':'泡泡')+'嘅根。仲有一條射線落喺度，佢都係加倍 '+P.per+' 次返原位。係邊條？');mpb.innerHTML='';return;}
var g=K.guess[0]+'/'+K.guess[1];
put(mps,(K.right?'Right: ':'Not '+g+': ')+f+' and '+f2+' land on the same root.',(K.right?'啱：':'唔係 '+g+'：')+f+' 同 '+f2+' 落喺同一個根。');
put(mpr,'Both come back after '+P.per+' doublings. Between them lies the wake (the bright part; outside it is dimmed): the whole '+(P.L.copy?'small copy':'bulb')+' and everything growing from it, '+hi+' − '+lo+' = '+wd+' of a turn. Lavaurs: join the angles of each loop in order, never crossing a line already drawn, and every pair comes out right.','兩條都係加倍 '+P.per+' 次返原位。佢哋之間就係尾流（光嗰片；外面調暗咗）：成個'+(P.L.copy?'細複製品':'泡泡')+'同上面生出嚟嘅所有嘢，闊 '+hi+' − '+lo+' = '+wd+' 個圈。Lavaurs：逐個循環按次序連埋啲角度，永遠唔穿過已經畫咗嘅線，每一對都會啱。');
var a=P.block,b=P.block2,diff=function(x,y){return x.split('').map(function(c,j){return c===y[j]?c:'<span class="head">'+c+'</span>';}).join('');};
mpb.innerHTML=f+' = 0.<b>'+diff(a,b)+'</b> <b>'+a+'</b>… · '+f2+' = 0.<b>'+diff(b,a)+'</b> <b>'+b+'</b>…';}
// Rung 13: small copies — pick a copy and a big-set angle, tune it in (0 → A, 1 → B), guess the loop where it lands.
var BIG={'1.3':['the 1/2 bulb','1/2 泡泡'],'1.7':['the 1/3 bulb','1/3 泡泡'],'2.7':['the 1/3 bulb','1/3 泡泡'],'1.15':['the 1/4 bulb','1/4 泡泡'],'3.7':['the small copy at −1.75','−1.75 嗰個細複製品']};
var OWN={'1.3':['own 1/2 bulb','1/2 泡泡'],'1.7':['own 1/3 bulb','1/3 泡泡'],'2.7':['own 1/3 bulb','1/3 泡泡'],'1.15':['own 1/4 bulb','1/4 泡泡'],'3.7':['own small copy, where −1.75 sits in the big set','細複製品，喺大集合 −1.75 嘅位置']};
function copies(L){var K=L.copy,X=K.X,i;
for(i=0;i<mcp.length;i++){var d=mcp[i].dataset;mcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mtp.length;i++){var e=mtp[i].dataset;mtp[i].setAttribute('aria-pressed',String(+e.k===K.t.k&&+e.n===K.t.n&&K.tunedPicked));}
$('mCopyWait').hidden=!K.pending;mcs.hidden=!!K.pending;if(K.pending){mcg.hidden=mcr.hidden=mcbr.hidden=true;put(mci,'','');return;}
mcg.hidden=K.j||!X;mcr.hidden=K.j||!X||!K.guess;mcbr.hidden=K.j||!X||!K.guess;
if(K.j||!X){put(mci,'','');put(mcs,'This is a Julia set. Pick a small copy to fly back to the Mandelbrot set.','呢個係 Julia 集合。揀一個細複製品，飛返去 Mandelbrot 集合。');return;}
var T=X.T,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),t=K.t.k+'/'+K.t.n,tf=T.j+'/'+T.D+(T.j/T.D===T.k/T.n&&T.D!==T.n?' = '+T.k+'/'+T.n:''),key=K.t.k+'.'+K.t.n,nm=BIG[key],own=OWN[key],p=T.p,q=T.q,big=X.bigLoop;
put(mci,lo+' and '+hi+' land together on '+cz(C.root)+' — and between them sits a whole small Mandelbrot set, heart, bulbs, antennas and all. Its rays are the big set\'s rays in disguise: write an angle in binary, swap every 0 for A = '+T.A+' and every 1 for B = '+T.B+'.',lo+' 同 '+hi+' 一齊落喺 '+cz(C.root)+' — 佢哋之間有一個完整嘅細 Mandelbrot 集合，心形、泡泡、觸鬚乜都齊。佢嘅射線就係大集合嘅射線換咗件衫：將一個角度寫成二進制，每個 0 換成 A = '+T.A+'，每個 1 換成 B = '+T.B+'。');
mcg.innerHTML=X.choices.map(function(n){var me=K.guess===n,right=n===X.loop,cls='guess'+(K.guess&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+n+'" aria-pressed="'+(!!K.guess&&right)+'"'+(K.guess?' disabled':'')+'>'+(window.__zh?'循環 ':'loop ')+n+'</button>';}).join('');
mcb.innerHTML=t+' = 0.'+T.bits.split('').map(function(x){return '<b>'+x+'</b>';}).join(' ')+'… → 0.'+T.bits.split('').map(function(x){return x==='1'?'<span class="head">'+T.B+'</span>':'<b>'+T.A+'</b>';}).join(' ')+'… = '+tf;
if(!K.guess){put(mcs,'On the big set, '+t+' lands on '+nm[0]+' (loop '+big+'). Tuned into this copy it becomes '+tf+', and its ray (amber) lands on the copy\'s '+own[0]+'. What loop?','喺大集合，'+t+' 落喺'+nm[1]+'（循環 '+big+'）。調諧入呢個複製品，佢變成 '+tf+'，佢條射線（黃色）落喺複製品自己嘅'+own[1]+'。循環幾多？');return;}
put(mcs,(K.right?'Right: ':'Not loop '+K.guess+': ')+'loop '+big+' × '+p+' = '+X.loop+'.',(K.right?'啱：':'唔係循環 '+K.guess+'：')+'循環 '+big+' × '+p+' = '+X.loop+'。');
put(mcr,'Each digit of '+t+' became a block of '+p+', so doubling '+tf+' '+p+' times does what doubling '+t+' once does: the copy\'s heart loops '+p+', and every loop inside the copy is the big set\'s loop times '+p+'. Its block: '+q+' × '+p+' = '+T.per+' digits before it repeats.','數字 '+t+' 每個位變成 '+p+' 個位一組，所以 '+tf+' 加倍 '+p+' 次，等於 '+t+' 加倍一次：複製品嘅心形循環 '+p+'，複製品入面每個循環都係大集合嘅循環乘 '+p+'。佢嗰組數字：'+q+' × '+p+' = '+T.per+' 個位先重複。');}
var TIPB={'1.2':['−2, the far tip of the big set','−2，大集合最尾嘅尖'],'1.6':['c = i, an antenna tip','c = i，一個觸鬚嘅尖'],'1.4':['a tip on the 1/3 bulb\'s antenna','1/3 泡泡觸鬚上面一個尖'],'5.12':['the 1/2 bulb\'s junction, −1.5437','1/2 泡泡嘅分叉點，−1.5437']};
var TIPO={'1.2':['own −2: its far tip','自己嘅 −2：佢最尾嘅尖'],'1.6':['own i','自己嘅 i'],'1.4':['own tip on its 1/3 bulb\'s antenna','自己 1/3 泡泡觸鬚上面嘅尖'],'5.12':['own junction on its 1/2 bulb\'s antenna','自己 1/2 泡泡觸鬚嘅分叉點']};
function tips(L){var K=L.tip,X=K.X,i;
for(i=0;i<mkcp.length;i++){var d=mkcp[i].dataset;mkcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mkp.length;i++){var e=mkp[i].dataset;mkp[i].setAttribute('aria-pressed',String(+e.k===K.t.k&&+e.n===K.t.n&&K.tipPicked));}
$('mTipWait').hidden=!K.pending;mkS.hidden=!!K.pending;if(K.pending){mkg.hidden=mkr.hidden=mkbr.hidden=true;put(mki,'','');return;}
mkg.hidden=K.j||!X;mkr.hidden=K.j||!X||!K.guess;mkbr.hidden=K.j||!X||!K.guess;
if(K.j||!X){put(mki,'','');put(mkS,'This is a Julia set. Pick a small copy to fly back to the Mandelbrot set.','呢個係 Julia 集合。揀一個細複製品，飛返去 Mandelbrot 集合。');return;}
var T=X.T,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),t=K.t.k+'/'+K.t.n,tf=T.k+'/'+T.n,key=K.t.k+'.'+K.t.n,nm=TIPB[key],own=TIPO[key],p=T.p,a=T.a;
var sw=function(bits,cls){return bits.split('').map(function(x){return x==='1'?'<span class="head">'+T.B+'</span>':'<b>'+T.A+'</b>';}).join(' ');};
put(mki,'Between '+lo+' and '+hi+' sits a small copy of the whole set (cusp '+cz(C.root)+'), and every tip of the big set has a twin on it. Tune an angle with a head: swap every digit, head and block alike, 0 → A = '+T.A+', 1 → B = '+T.B+'.',lo+' 同 '+hi+' 之間有一個成個集合嘅細複製品（尖角 '+cz(C.root)+'），大集合每個尖喺佢上面都有個孖生。調諧一個有頭嘅角度：每個位都換，頭同重複嗰組一樣，0 → A = '+T.A+'，1 → B = '+T.B+'。');
mkg.innerHTML=X.choices.map(function(n){var me=K.guess===n,right=n===X.hops,cls='guess'+(K.guess&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+n+'" aria-pressed="'+(!!K.guess&&right)+'"'+(K.guess?' disabled':'')+'>'+n+(window.__zh?' 下':(n===1?' hop':' hops'))+'</button>';}).join('');
mkb.innerHTML=t+' = 0.'+T.head.split('').map(function(x){return '<b>'+x+'</b>';}).join(' ')+' | '+T.bits.split('').map(function(x){return '<b>'+x+'</b>';}).join(' ')+'… → 0.'+sw(T.head)+' | '+sw(T.bits)+' '+sw(T.bits)+'… = '+tf;
if(!K.guess){put(mkS,'On the big set, '+t+' lands on '+nm[0]+': c takes '+X.bigHops+' hop'+(X.bigHops===1?'':'s')+', then goes round a loop of '+X.bigLoop+'. Tuned into this copy it becomes '+tf+', and its ray (amber) lands on the copy\'s '+own[0]+'. The copy\'s tip — after how many hops of c does it start going round?','喺大集合，'+t+' 落喺'+nm[1]+'：c 跳 '+X.bigHops+' 下，之後兜一個 '+X.bigLoop+' 嘅循環。調諧入呢個複製品，佢變成 '+tf+'，佢條射線（黃色）落喺複製品'+own[1]+'。複製品呢個尖 — c 要跳幾多下先開始兜圈？');return;}
put(mkS,(K.right?'Right: ':'Not '+K.guess+': ')+a+' × '+p+' = '+X.hops+' hops, then round a loop of '+X.bigLoop+' × '+p+' = '+X.loop+'.',(K.right?'啱：':'唔係 '+K.guess+'：')+a+' × '+p+' = '+X.hops+' 下，之後兜一個 '+X.bigLoop+' × '+p+' = '+X.loop+' 嘅循環。');
put(mkr,'The head of '+t+' is '+a+' digit'+(a===1?'':'s')+' long; each became a block of '+p+', so the tuned head is '+a+' × '+p+' = '+T.pre+' digits and its block '+T.q+' × '+p+' = '+T.per+'. c at '+cz(X.point)+' takes '+X.hops+' hops before it lands on its loop, as many as the head is long — just as on the big set, '+X.bigHops+' hop'+(X.bigHops===1?'':'s')+' for '+t+'.',t+' 個頭有 '+a+' 個位；每個位變成 '+p+' 個位一組，所以調諧咗之後個頭有 '+a+' × '+p+' = '+T.pre+' 個位，重複嗰組有 '+T.q+' × '+p+' = '+T.per+' 個位。喺 '+cz(X.point)+' 嘅 c 跳 '+X.hops+' 下先落到佢嘅循環，同個頭一樣長 — 好似大集合 '+t+' 跳 '+X.bigHops+' 下一樣。');}
var FORKB={'1.2':['the 1/2 bulb\'s junction, −1.5437','1/2 泡泡嘅分叉點，−1.5437'],'1.3':['the 1/3 bulb\'s junction, −0.1011 + 0.9563i','1/3 泡泡嘅分叉點，−0.1011 + 0.9563i'],'1.4':['the 1/4 bulb\'s junction, 0.3664 + 0.5915i','1/4 泡泡嘅分叉點，0.3664 + 0.5915i']};
function forks(L){var K=L.fork,X=K.X,i;
for(i=0;i<mfkcp.length;i++){var d=mfkcp[i].dataset;mfkcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mfkp.length;i++){var e=mfkp[i].dataset;mfkp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
$('mForkWait').hidden=!K.pending;mfks.hidden=!!K.pending;if(K.pending){mfkg.hidden=mfkr.hidden=mfkbr.hidden=true;put(mfki,'','');return;}
mfkg.hidden=K.j||!X;mfkr.hidden=K.j||!X||!K.guess;mfkbr.hidden=K.j||!X||!K.guess;
if(K.j||!X){put(mfki,'','');put(mfks,'This is a Julia set. Pick a small copy to fly back to the Mandelbrot set.','呢個係 Julia 集合。揀一個細複製品，飛返去 Mandelbrot 集合。');return;}
var C=X.C,B=X.B,T0=X.Ts[0],lo=C.lo.join('/'),hi=C.hi.join('/'),nm=FORKB[K.f.k+'.'+K.f.n],p=X.p,q=B.rays.length,big=B.rays.map(function(r){return r.join('/');}).join(', '),bigZh=B.rays.map(function(r){return r.join('/');}).join('、');
var dg=function(bits){return bits.split('').map(function(x){return '<b>'+x+'</b>';}).join(' ');};
var sw=function(T,bits){return bits.split('').map(function(x){return x==='1'?'<span class="head">'+T.B+'</span>':'<b>'+T.A+'</b>';}).join(' ');};
put(mfki,'Between '+lo+' and '+hi+' sits a small copy of the whole set (cusp '+cz(C.root)+'). On the big set, '+nm[0]+' is a fork: '+q+' rays land there ('+big+'). Tune every one into the copy, head and block alike: 0 → A = '+T0.A+', 1 → B = '+T0.B+'.',lo+' 同 '+hi+' 之間有一個成個集合嘅細複製品（尖角 '+cz(C.root)+'）。喺大集合，'+nm[1]+'係一個分叉：'+q+' 條射線落喺度（'+bigZh+'）。將每一條都調諧入複製品，頭同重複嗰組一樣：0 → A = '+T0.A+'，1 → B = '+T0.B+'。');
mfkg.innerHTML=X.choices.map(function(n){var me=K.guess===n,right=n===X.count,cls='guess'+(K.guess&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+n+'" aria-pressed="'+(!!K.guess&&right)+'"'+(K.guess?' disabled':'')+'>'+n+(window.__zh?' 條':' rays')+'</button>';}).join('');
mfkb.innerHTML=X.Ts.map(function(T,i){return (i+1)+'. '+B.rays[i].join('/')+' = 0.'+dg(T.head)+' | '+dg(T.bits)+'… → 0.'+sw(T,T.head)+' | '+sw(T,T.bits)+'… = '+T.k+'/'+T.n;}).join('<br>');
if(!K.guess){put(mfks,'Tuned into this copy, the '+q+' rays become '+q+' new angles. How many rays land together on the copy\'s own fork (white dot)?','調諧入呢個複製品，嗰 '+q+' 條射線變成 '+q+' 個新角度。有幾多條射線一齊落喺複製品自己嘅分叉（白點）？');return;}
put(mfks,(K.right?'Right: ':'Not '+K.guess+': ')+X.count+' rays (amber), as many as on the big set\'s fork: a '+X.count+'-arm fork of the copy.',(K.right?'啱：':'唔係 '+K.guess+'：')+X.count+' 條射線（黃色），同大集合嘅分叉一樣多：複製品一個 '+X.count+' 支嘅分叉。');
put(mfkr,'Tuning swaps digits for blocks but never adds or drops a ray: each of the '+q+' rays has one tuned twin, and '+(X.count===2?'both':'all '+X.count)+' land on '+cz(X.point)+', the copy\'s own fork, numbered 1 to '+X.count+' round it in the same order as '+big+' (a smaller angle stays smaller). c there takes '+B.hops+' × '+p+' = '+X.hops+' hops, then goes round a loop of '+B.loop+' × '+p+' = '+X.loop+'.','調諧將數字換成一組組，但唔會多咗或者少咗射線：'+q+' 條射線各有一個調諧咗嘅孖生，'+X.count+' 條全部落喺 '+cz(X.point)+'，即係複製品自己嘅分叉，1 至 '+X.count+' 繞住佢嘅次序同 '+bigZh+' 一樣（細啲嘅角度調諧咗都係細啲）。喺度嘅 c 跳 '+B.hops+' × '+p+' = '+X.hops+' 下，之後兜一個 '+B.loop+' × '+p+' = '+X.loop+' 嘅循環。');}
function arms(L){var K=L.arms,A=K.A,G=K.big,i;
for(i=0;i<mamcp.length;i++){var d=mamcp[i].dataset;mamcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mamp.length;i++){var e=mamp[i].dataset;mamp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mamsd.length;i++)mamsd[i].setAttribute('aria-pressed',String(!K.j&&mamsd[i].dataset.side===K.side));
$('mArmWait').hidden=!K.pending;mams.hidden=!!K.pending;if(K.pending){mamg.hidden=mamr.hidden=true;put(mami,'','');return;}
mamg.hidden=K.j||!A;mamr.hidden=K.j||!A||!K.guess;
if(K.j||!A){put(mami,'','');put(mams,'This is a Julia set. Pick a small copy to fly back to the Mandelbrot set.','呢個係 Julia 集合。揀一個細複製品，飛返去 Mandelbrot 集合。');return;}
var X=A.X,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),nm=FORKB[K.f.k+'.'+K.f.n],q=X.count,rays=X.Ts.map(function(T){return T.k+'/'+T.n;}),en=rays.join(', '),zh=rays.join('、');
put(mami,'Rung 15 tuned the '+q+' rays of '+nm[0]+' into the copy between '+lo+' and '+hi+': all '+q+' land on '+cz(X.point)+', the copy\'s own fork. Now zoom in on it: the dashed circle is 0.01 × the copy\'s size across, and the amber lines are its rays coming in ('+en+').','第 15 級將'+nm[1]+'嗰 '+q+' 條射線調諧入 '+lo+' 同 '+hi+' 之間嘅複製品：'+q+' 條全部落喺 '+cz(X.point)+'，即係複製品自己嘅分叉。而家放大佢：虛線圈嘅半徑係複製品大細嘅 0.01，黃色線係落喺度嘅射線（'+zh+'）。');
mamg.innerHTML=A.choices.map(function(n){var me=K.guess===n,right=n===A.n,cls='guess'+(K.guess&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+n+'" aria-pressed="'+(!!K.guess&&right)+'"'+(K.guess?' disabled':'')+'>'+n+(window.__zh?' 支':' arms')+'</button>';}).join('');
if(!K.guess){put(mams,K.side==='big'?'This is the big set\'s junction, where rung 5 counted '+(G?G.n:q)+' arms. Fly back to the copy\'s fork: how many arms meet there (white dot)?':'How many arms meet at the copy\'s fork (white dot)? Count them on screen, then pick.',K.side==='big'?'呢度係大集合嘅分叉點，第 5 級數過有 '+(G?G.n:q)+' 支。飛返去複製品嘅分叉：嗰度有幾多支交匯（白點）？':'複製品嘅分叉（白點）有幾多支交匯？喺螢幕上數吓，再揀。');return;}
put(mams,(K.right?'Right: ':'Not '+K.guess+': ')+A.n+' arms, numbered 1 to '+A.n+' round the fork. Beside it, the big set\'s junction: '+(G?G.n:q)+' arms (rung 5).',(K.right?'啱：':'唔係 '+K.guess+'：')+A.n+' 支，繞住分叉編咗 1 至 '+A.n+' 號。並排睇，大集合嘅分叉點：'+(G?G.n:q)+' 支（第 5 級）。');
put(mamr,'The walk round the circle meets the set '+A.crossings+' times (light dots): the arms and the hairs on them. The '+q+' rays cut the circle into '+q+' pieces (amber ticks), and each piece holds one arm with its hairs: '+A.n+' arms, as many as rays. Tap The big set\'s junction to see the same walk there: '+(G?G.crossings:q)+' crossings, '+(G?G.n:q)+' arms.','繞住個圈行一轉，碰到集合 '+A.crossings+' 次（淺色點）：支同支上面啲毛。'+q+' 條射線將個圈切成 '+q+' 段（黃色刻度），每段裝住一條支連埋佢啲毛：'+A.n+' 支，同射線一樣多。撳「大集合嘅分叉點」睇吓同一個方法喺嗰度：碰到 '+(G?G.crossings:q)+' 次，'+(G?G.n:q)+' 支。');}
function gapDeg(a){return (a*180/Math.PI).toFixed(2)+'°';}
function wigName(id){return id==='rho'?'|ρ|':id==='rho2'?'|ρ|²':id==='lam'?'|λ|':'2';}
function wiggles(L){var K=L.wiggle,W=K.W,i;
for(i=0;i<mwgcp.length;i++){var d=mwgcp[i].dataset;mwgcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mwgp.length;i++){var e=mwgp[i].dataset;mwgp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mwgsd.length;i++)mwgsd[i].setAttribute('aria-pressed',String(mwgsd[i].dataset.side===K.side));
for(i=0;i<mwgz.length;i++)mwgz[i].setAttribute('aria-pressed',String(K.side!=='other'&&+mwgz[i].dataset.k===K.k));
$('mWigWait').hidden=!K.pending;mwgs.hidden=!!K.pending;if(K.pending){mwgg.hidden=mwgzb.hidden=mwgr.hidden=true;put(mwgi,'','');return;}
var g=K.guess!==null;mwgg.hidden=!W;mwgzb.hidden=!W||!g;mwgr.hidden=!W||!g;
if(!W){put(mwgi,'','');put(mwgs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');return;}
var X=W.X,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),n=X.count,sz=W.size.toFixed(3),tn=(W.turn*180/Math.PI).toFixed(1).replace('-','−'),slot=360/n,m=Math.round(W.turn*180/Math.PI/slot),left=(W.turn*180/Math.PI-m*slot).toFixed(1).replace('-','−');
put(mwgi,'Rung 18 matched the two pictures with λ. Now each picture on its own. The copy\'s fork c = '+cz(X.point)+' (between '+lo+' and '+hi+') takes '+X.hops+' hops, then lands on a loop of '+X.loop+' hops at w = '+cz(W.S.T.w)+'. Going once round that loop stretches everything near w by its multiplier ρ = (f^'+X.loop+')′(w) = '+cz(W.rho)+'. Amber ticks: where the rays cut the circle.','第 18 級用 λ 將兩幅圖對埋。而家逐幅睇。複製品嘅分叉 c = '+cz(X.point)+'（'+lo+' 同 '+hi+' 之間）跳 '+X.hops+' 下，就落喺 w = '+cz(W.S.T.w)+' 一個 '+X.loop+' 跳嘅循環。兜呢個循環一個圈，將 w 附近嘅嘢全部拉長佢嘅乘數 ρ = (f^'+X.loop+')′(w) = '+cz(W.rho)+'。黃色刻度：射線切個圈嘅位。');
mwgg.innerHTML=W.choices.map(function(q){var me=K.guess===q.id,right=q.id==='rho',cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+q.id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+'>'+wigName(q.id)+(q.id==='two'?'':' = '+q.v.toFixed(3))+'</button>';}).join('');
if(!g){put(mwgs,'Zoom in on c by how much to see the same picture again (the smallest zoom)?','要放大幾多倍，先會喺 c 再見到同一幅圖（最細嗰個）？');return;}
put(mwgs,(K.right?'Right: ':'Not '+wigName(K.guess)+': ')+'|ρ| = '+sz+', turned by arg ρ = '+tn+'°: that is '+m+'/'+n+' of a turn, so the '+n+' arms swap places, plus '+left+'° left over, the rays\' spiral. Tap ×ρ, ×ρ², ×ρ³: white ticks are this picture\'s cuts, amber the picture one zoom before.',(K.right?'啱：':'唔係 '+wigName(K.guess)+'：')+'|ρ| = '+sz+'，轉 arg ρ = '+tn+'°：即係 '+m+'/'+n+' 個圈，所以 '+n+' 支調位，仲剩 '+left+'°，係射線嘅螺旋。撳 ×ρ、×ρ²、×ρ³：白色刻度係呢幅圖嘅切點，黃色係放大前一幅。');
var jg=W.zooms.slice(1).map(function(z){return gapDeg(z.jgap);}).join(', '),mg=W.zooms.slice(1).map(function(z){return gapDeg(z.mgap);}).join(', '),x=Math.floor(Math.min.apply(null,W.zooms.slice(1).map(function(z){return z.mgap/z.jgap;})));
var pw=['','','²','³'][K.k]||'',gp=K.k>0?gapDeg(K.side==='julia'?W.zooms[K.k].jgap:W.zooms[K.k].mgap):'';
var on=K.side==='other'||K.k<0?['This is not one of the zooms: tap a zoom or a picture to come back.','呢個唔係其中一個放大：撳一個放大或者一幅圖返嚟。']:K.k===0?['Zoom ×1: nothing to compare yet.','放大 ×1：未有嘢比較。']:['On show: zoom ×ρ'+pw+', '+(K.side==='julia'?'the Julia set':'the Mandelbrot set')+', gap '+gp+'.','而家：放大 ×ρ'+pw+'，'+(K.side==='julia'?'Julia 集合':'Mandelbrot 集合')+'，差 '+gp+'。'];
put(mwgr,'Worst gap between a white tick and the amber one it lands on, after each ρ-zoom. The Julia set: '+jg+', shrinking with the circle: it repeats. The Mandelbrot set: '+mg+': it repeats too, but its gap stays over '+x+' times the Julia set\'s and shrinks more slowly: the wiggle. '+on[0],'白色刻度同佢落喺嘅黃色刻度，每放大 ρ 倍之後最大嘅差。Julia 集合：'+jg+'，同個圈一齊縮細：佢重複。Mandelbrot 集合：'+mg+'：都會重複，但差距一直係 Julia 集合嘅 '+x+' 倍以上，縮得慢啲：呢個就係擺動。'+on[1]);}
function sig(a){var d=a*180/Math.PI;return (d>=0.1?d.toFixed(2):d.toPrecision(2))+'°';}
function powDeg(p){return (p>=0?String(Math.pow(10,p)):'0.'+'0'.repeat(-p-1)+'1')+'°';}
function dieName(q){return q.id==='less'?['about '+q.v+'×','大約 '+q.v+' 倍']:[q.v+'×',q.v+' 倍'];}
function diePlot(R,d){var w=Math.max(280,Math.round(plotW(mwdpl)||360)),G=M.ratePlot(R,w),b=G.box,zh=!!window.__zh,i;
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+G.w+' '+G.h+'" width="'+G.w+'" height="'+G.h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'對數圖：每個差對住佢個圈':'Log-log plot: each gap against its circle')+'">';
s+='<rect x="'+b[0]+'" y="'+b[1]+'" width="'+(b[2]-b[0])+'" height="'+(b[3]-b[1])+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
G.yticks.forEach(function(t){s+='<line x1="'+b[0]+'" x2="'+b[2]+'" y1="'+t.y.toFixed(1)+'" y2="'+t.y.toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(b[0]-6,t.y+4,powDeg(t.p),powDeg(t.p),'end');});
var xl=['r','r/10','r/100','r/10³','r/10⁴'];
G.xticks.forEach(function(t){s+='<line x1="'+t.x.toFixed(1)+'" x2="'+t.x.toFixed(1)+'" y1="'+b[1]+'" y2="'+b[3]+'" stroke="rgba(242,240,234,'+(t.d===d?'.55" stroke-dasharray="4 4':'.12')+'"/>'+tx(t.x,b[3]+16,xl[t.d],xl[t.d],t.d===0?'start':t.d===4?'end':'middle');});
s+=tx((b[0]+b[2])/2,b[3]+34,'the circle, 10× smaller each step →','個圈，每格細 10 倍 →','middle');
s+=tx(14,(b[1]+b[3])/2,'gap','差','middle',' transform="rotate(-90 14 '+((b[1]+b[3])/2).toFixed(1)+')"');
[[G.j,'#f2f0ea'],[G.m,'#f5a623']].forEach(function(S){var l=S[0].line;s+='<line x1="'+l[0][0].toFixed(1)+'" y1="'+l[0][1].toFixed(1)+'" x2="'+l[1][0].toFixed(1)+'" y2="'+l[1][1].toFixed(1)+'" stroke="'+S[1]+'" stroke-width="2"/>';
for(i=0;i<S[0].pts.length;i++)s+='<circle cx="'+S[0].pts[i][0].toFixed(1)+'" cy="'+S[0].pts[i][1].toFixed(1)+'" r="5" fill="'+S[1]+'" stroke="#0b0b10" stroke-width="2"/>';});
putHTML(mwdpl,s+'</svg>');}
// Rung 21: the climb of gap / r predicted from dρ/dc against rung 20's measured climb.
function logName(id){return id==='same'?['All the same','全部一樣']:['1/'+id.split('.')[1]+' fork','1/'+id.split('.')[1]+' 分叉'];}
function logPlot(G,d){var w=Math.max(280,Math.round(plotW(mlgpl)||360)),h=Math.round(Math.max(190,Math.min(300,0.55*w))),x0=48,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh,i;
var ms=G.R.mperR,pl=G.line,hi=Math.ceil(Math.max.apply(null,ms.concat(pl))),X=function(k){return x0+(x1-x0)*k/4;},Y=function(v){return y1-(y1-y0)*(v-1)/(hi-1);};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'差 / r 每個圈：量到（黃點）同預計（白線）':'gap / r on each circle: measured (amber dots) and predicted (white line)')+'">';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
for(var v=1;v<=hi;v++)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,v+'×',v+'×','end');
var xl=['r','r/10','r/100','r/10³','r/10⁴'];
for(i=0;i<5;i++)s+='<line x1="'+X(i).toFixed(1)+'" x2="'+X(i).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,'+(i===d?'.55" stroke-dasharray="4 4':'.12')+'"/>'+tx(X(i),y1+16,xl[i],xl[i],i===0?'start':i===4?'end':'middle');
s+=tx((x0+x1)/2,y1+34,'the circle, 10× smaller each step →','個圈，每格細 10 倍 →','middle');
s+=tx(14,(y0+y1)/2,'gap / r','差 / r','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<line x1="'+X(0).toFixed(1)+'" y1="'+Y(pl[0]).toFixed(1)+'" x2="'+X(4).toFixed(1)+'" y2="'+Y(pl[4]).toFixed(1)+'" stroke="#f2f0ea" stroke-width="2" stroke-dasharray="6 4"/>';
for(i=0;i<5;i++)s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(ms[i]).toFixed(1)+'" r="5" fill="#f5a623" stroke="#0b0b10" stroke-width="2"/>';
putHTML(mlgpl,s+'</svg>');}
function startName(id){return {less:['Smaller','細啲'],same:['About the same','差唔多一樣'],few:['A few times bigger (2–5×)','大幾倍（2–5 倍）'],ten:['Ten times bigger or more','大十倍或以上']}[id];}
function degs(a){var g=a*180/Math.PI;return (g<0.1?g.toFixed(4):g<1?g.toFixed(3):g.toFixed(2))+'°';}
function startPlot(G,d){var w=Math.max(280,Math.round(plotW(mstpl)||360)),h=Math.round(Math.max(190,Math.min(300,0.55*w))),x0=48,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh,i;
var ms=G.mline,pl=G.pline,jl=G.stages[0].line,hi=Math.ceil(Math.max.apply(null,ms.concat(pl))),X=function(k){return x0+(x1-x0)*k/4;},Y=function(v){return y1-(y1-y0)*v/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈嘅差 / r：量到（黃點）、預計（白色虛線）、J_c 經 λ（灰線）':'gap / r on each circle: measured (amber dots), predicted (dashed white), J_c through λ (grey)')+'">';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
var step=hi>12?4:hi>6?2:1;
for(var v=0;v<=hi;v+=step)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,v+'×',v+'×','end');
var xl=['r','r/10','r/100','r/10³','r/10⁴'];
for(i=0;i<5;i++)s+='<line x1="'+X(i).toFixed(1)+'" x2="'+X(i).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,'+(i===d?'.55" stroke-dasharray="4 4':'.12')+'"/>'+tx(X(i),y1+16,xl[i],xl[i],i===0?'start':i===4?'end':'middle');
s+=tx((x0+x1)/2,y1+34,'the circle, 10× smaller each step →','個圈，每格細 10 倍 →','middle');
s+=tx(14,(y0+y1)/2,'gap / r (× Julia)','差 / r（Julia 嘅倍數）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
var poly=function(ys){return ys.map(function(y,k){return X(k).toFixed(1)+','+Y(y).toFixed(1);}).join(' ');};
s+='<polyline points="'+poly([1,1,1,1,1])+'" fill="none" stroke="#9a97a3" stroke-width="1.5" stroke-dasharray="2 4"/>';
s+='<polyline points="'+poly(jl)+'" fill="none" stroke="#9a97a3" stroke-width="2"/>';
s+='<polyline points="'+poly(pl)+'" fill="none" stroke="#f2f0ea" stroke-width="2" stroke-dasharray="6 4"/>';
for(i=0;i<5;i++)s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(ms[i]).toFixed(1)+'" r="5" fill="#f5a623" stroke="#0b0b10" stroke-width="2"/>';
putHTML(mstpl,s+'</svg>');}
var startRows=null;
function startRowLanded(){var L2=ex.ladder();if(L2.md===22&&L2.wstart&&L2.wstart.guess!==null)startTable(L2.wstart);}
function startTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!startRows){startRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!startRows[i]&&M.chainReady(22,p[0],p[1]))startRows[i]=M.rowKeep('start',M.wiggleStart(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;};
putRows(mstb,all.map(function(p,i){var G=startRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!G)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td class="x">'+G.a.measured.toFixed(2)+'</td><td>'+G.a.predicted.toFixed(2)+'</td><td>'+G.first.toFixed(2)+'</td><td>'+G.rest[0].toFixed(2)+'–'+G.rest[1].toFixed(2)+'</td></tr>';}));
var next=startRows.indexOf(null);
if(next<0){var fs=startRows.map(function(G){return G.first;}),lo=Math.min.apply(null,startRows.map(function(G){return G.rest[0];})).toFixed(2),hi=Math.max.apply(null,startRows.map(function(G){return G.rest[1];})).toFixed(2),flo=Math.min.apply(null,fs).toFixed(2),fhi=Math.max.apply(null,fs).toFixed(2);
put(mstsm,'All 12 copy × fork, measured / predicted: on r/10 to r/10⁴ '+lo+'–'+hi+' (within 7%); on the biggest circle r '+flo+'–'+fhi+' (the first order runs out there).','12 個複製品 × 分叉，量到 / 預計：r/10 至 r/10⁴ '+lo+'–'+hi+'（7% 以內）；最大嗰個圈 r '+flo+'–'+fhi+'（一階喺嗰度唔夠）。');return;}
put(mstsm,'','');
all.forEach(function(p,i){if(!startRows[i]&&!preNow)M.chainAsk(22,p[0],p[1],startRowLanded);});}
function starts(L,pre){var K=L.wstart,G=K.G,i;
for(i=0;i<mstcp.length;i++){var d=mstcp[i].dataset;mstcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mstp.length;i++){var e=mstp[i].dataset;mstp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mstd.length;i++)mstd[i].setAttribute('aria-pressed',String(+mstd[i].dataset.d===K.d));
var g=K.guess!==null;mstw.hidden=!K.pending;msts.hidden=K.pending;mstg.hidden=!G;var sh=!G||!g?(G&&!K.pending||K.pending&&mstpl._pre?1:0):2;shown(mstpl,sh);shown(mstr,sh);shown(msta,sh);
if(K.pending){put(msti,'','');if(!mstpl._pre)putHTML(mstpl,'');return;}
if(!G){put(msti,'','');put(msts,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mstpl,'');return;}
var X=G.X,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),cx=function(a){return cplx(a[0],a[1],0);},C0=G.circles[0];
put(msti,'Rung 21 predicted how fast the Mandelbrot gap / r climbs round the copy\'s fork c = '+cz(X.point)+' (between '+lo+' and '+hi+'), but still divided by the measured first circle\'s gap / r: the a in gap ≈ r × (a + b · log(1/r)). Here the whole gap is predicted from the Julia set J_c alone. A point c′ = c + ε is on a parameter ray where it sits on its own Julia set\'s ray, so ε = λη · exp((D − α₂/α) λη + (β₂/β) η): rung 18\'s picture (J_c through λ), bent by the hops (α₂/α = '+cx(G.a2a)+', β₂/β = '+cx(G.b2b)+') and drifted by D, how J_c\'s own ray moves when c moves. D climbs by −ρ′/ρ every trip round the loop (rung 21\'s drift) from a start D₀ = '+cx(G.d0)+'. On the picture: rung 20\'s circles, the measured rays (amber), and once guessed the predicted rays (dashed white).','第 21 級預計到 Mandelbrot 集合嘅差 / r 喺複製品嘅分叉 c = '+cz(X.point)+'（'+lo+' 同 '+hi+' 之間）升得幾快，但仲係除以第一個圈量到嘅差 / r：差 ≈ r ×（a + b · log(1/r)）入面嘅 a。呢度成個差都預計，淨係用 Julia 集合 J_c。一點 c′ = c + ε 喺參數射線上面，即係佢喺自己個 Julia 集合嘅射線上面，所以 ε = λη · exp((D − α₂/α) λη + (β₂/β) η)：第 18 級嘅圖（J_c 經 λ），加跳嘅彎（α₂/α = '+cx(G.a2a)+'，β₂/β = '+cx(G.b2b)+'）同偏差 D：c 郁嘅時候 J_c 自己條射線點郁。D 每兜一個圈升 −ρ′/ρ（第 21 級嘅偏差），由起點 D₀ = '+cx(G.d0)+' 開始。圖上：第 20 級嘅圈、量到嘅射線（黃色），估完之後仲有預計嘅射線（白色虛線）。');
putHTML(mstg,K.ids.map(function(id){var me=K.guess===id,right=id===G.choices.right,nm=startName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(msts,'On the biggest circle r the Julia set\'s gap (rung 20) is '+degs(C0.jgap)+'. The Mandelbrot set\'s gap on the same circle is…','喺最大嗰個圈 r，Julia 集合嘅差（第 20 級）係 '+degs(C0.jgap)+'。Mandelbrot 集合喺同一個圈嘅差係…');if(!pre){preLater(22,starts);return;}}else{
var rn=startName(G.choices.right),gn=startName(K.guess);
put(msts,(K.right?'Right: ':'Not '+gn[0].toLowerCase()+': ')+'it is '+degs(C0.mgap)+', '+G.against.toFixed(2)+'× the Julia gap. Predicted from J_c alone: '+degs(C0.pgap)+' (measured / predicted '+G.first.toFixed(2)+').',(K.right?'啱：':'唔係'+gn[1]+'：')+'係 '+degs(C0.mgap)+'，Julia 嘅差嘅 '+G.against.toFixed(2)+' 倍。淨係用 J_c 預計：'+degs(C0.pgap)+'（量到 / 預計 '+G.first.toFixed(2)+'）。');}
startPlot(G,K.d);
var per=G.circles.map(function(c2,k){return ['r','r/10','r/100','r/10³','r/10⁴'][k]+' '+degs(c2.mgap)+' / '+degs(c2.pgap);}),st=G.stages.map(function(S){return S.line[0].toFixed(2);});
var on=K.d<0?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+['r','r/10','r/100','r/10³','r/10⁴'][K.d]+', measured / predicted '+G.circles[K.d].ratio.toFixed(2)+'.','而家：圈 '+['r','r/10','r/100','r/10³','r/10⁴'][K.d]+'，量到 / 預計 '+G.circles[K.d].ratio.toFixed(2)+'。'];
put(mstr,'Measured / predicted gap on each circle: '+per.join(', ')+'. On the plot, as multiples of the Julia gap / r: amber dots measured, dashed white predicted, grey J_c through λ alone. Built up on the biggest circle: J_c through λ '+st[0]+'×, + the climb '+st[1]+'×, + the drift\'s start D₀ '+st[2]+'×, + the hops\' bend '+st[3]+'×; measured '+G.a.measured.toFixed(2)+'×. '+on[0],'每個圈量到 / 預計嘅差：'+per.join('、')+'。圖上係 Julia 嘅差 / r 嘅倍數：黃點量到，白色虛線預計，灰線淨係 J_c 經 λ。喺最大嗰個圈一步步加：J_c 經 λ '+st[0]+' 倍，+ 升幅 '+st[1]+' 倍，+ 偏差嘅起點 D₀ '+st[2]+' 倍，+ 跳嘅彎 '+st[3]+' 倍；量到 '+G.a.measured.toFixed(2)+' 倍。'+on[1]);
startTable(K);}
function secondName(id){return {barely:['Barely moves it','差唔多唔郁'],part:['Closer, but still off','近咗，但仲差啲'],close:['Closes the gap (within 5%)','追返（5% 以內）'],over:['Overshoots','超過咗']}[id];}
function secondPlot(S,d){var w=Math.max(280,Math.round(plotW(mscpl)||360)),h=Math.round(Math.max(190,Math.min(300,0.55*w))),x0=48,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh,i;
var ms=S.mline,pl=S.pline,fl=S.fline,hi=Math.ceil(Math.max.apply(null,ms.concat(pl,fl))),X=function(k){return x0+(x1-x0)*k/4;},Y=function(v){return y1-(y1-y0)*v/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈嘅差 / r：量到（黃點）、二階（白色虛線）、一階（灰色點線）':'gap / r on each circle: measured (amber dots), second order (dashed white), first order (dotted grey)')+'">';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
var step=hi>12?4:hi>6?2:1;
for(var v=0;v<=hi;v+=step)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,v+'×',v+'×','end');
var xl=['r','r/10','r/100','r/10³','r/10⁴'];
for(i=0;i<5;i++)s+='<line x1="'+X(i).toFixed(1)+'" x2="'+X(i).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,'+(i===d?'.55" stroke-dasharray="4 4':'.12')+'"/>'+tx(X(i),y1+16,xl[i],xl[i],i===0?'start':i===4?'end':'middle');
s+=tx((x0+x1)/2,y1+34,'the circle, 10× smaller each step →','個圈，每格細 10 倍 →','middle');
s+=tx(14,(y0+y1)/2,'gap / r (× Julia)','差 / r（Julia 嘅倍數）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
var poly=function(ys){return ys.map(function(y,k){return X(k).toFixed(1)+','+Y(y).toFixed(1);}).join(' ');};
s+='<polyline points="'+poly(fl)+'" fill="none" stroke="#9a97a3" stroke-width="2" stroke-dasharray="2 4"/>';
s+='<polyline points="'+poly(pl)+'" fill="none" stroke="#f2f0ea" stroke-width="2" stroke-dasharray="6 4"/>';
for(i=0;i<5;i++)s+='<circle cx="'+X(i).toFixed(1)+'" cy="'+Y(ms[i]).toFixed(1)+'" r="5" fill="#f5a623" stroke="#0b0b10" stroke-width="2"/>';
putHTML(mscpl,s+'</svg>');}
var secondRows=null;
function secondRowLanded(){var L2=ex.ladder();if(L2.md===23&&L2.wsecond&&L2.wsecond.guess!==null)secondTable(L2.wsecond);}
function secondTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!secondRows){secondRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!secondRows[i]&&M.chainReady(23,p[0],p[1]))secondRows[i]=M.rowKeep('second',M.wiggleSecond(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;};
putRows(mscb,all.map(function(p,i){var S=secondRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!S)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+S.firstBig.toFixed(2)+'</td><td class="x">'+S.big.toFixed(2)+'</td><td>'+S.range[0].toFixed(2)+'–'+S.range[1].toFixed(2)+'</td></tr>';}));
var next=secondRows.indexOf(null);
if(next<0){var lo=Math.min.apply(null,secondRows.map(function(S){return S.range[0];})).toFixed(2),hi=Math.max.apply(null,secondRows.map(function(S){return S.range[1];})).toFixed(2),fs=secondRows.map(function(S){return S.firstBig;}),bs=secondRows.map(function(S){return S.big;}),flo=Math.min.apply(null,fs).toFixed(2),fhi=Math.max.apply(null,fs).toFixed(2),blo=Math.min.apply(null,bs).toFixed(2),bhi=Math.max.apply(null,bs).toFixed(2);
put(mscsm,'All 12 copy × fork, measured / predicted on the biggest circle: first order '+flo+'–'+fhi+', second order '+blo+'–'+bhi+'; second order on all five circles '+lo+'–'+hi+'.','12 個複製品 × 分叉，最大嗰個圈量到 / 預計：一階 '+flo+'–'+fhi+'，二階 '+blo+'–'+bhi+'；二階五個圈全部 '+lo+'–'+hi+'。');return;}
put(mscsm,'','');
all.forEach(function(p,i){if(!secondRows[i]&&!preNow)M.chainAsk(23,p[0],p[1],secondRowLanded);});}
function seconds(L,pre){var K=L.wsecond,S=K.S,i;
for(i=0;i<msccp.length;i++){var d=msccp[i].dataset;msccp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mscp.length;i++){var e=mscp[i].dataset;mscp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mscd.length;i++)mscd[i].setAttribute('aria-pressed',String(+mscd[i].dataset.d===K.d));
var g=K.guess!==null;mscw.hidden=!K.pending;mscs.hidden=K.pending;mscg.hidden=!S;var sh=!S||!g?(S&&!K.pending||K.pending&&mscpl._pre?1:0):2;shown(mscpl,sh);shown(mscr,sh);shown(msca,sh);
if(K.pending){put(msci,'','');if(!mscpl._pre)putHTML(mscpl,'');return;}
if(!S){put(msci,'','');put(mscs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mscpl,'');return;}
var X=S.X,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),cx=function(a){return cplx(a[0],a[1],0);},C0=S.circles[0],fb=S.firstBig.toFixed(2);
put(msci,'Rung 22 predicted the whole gap round the copy\'s fork c = '+cz(X.point)+' (between '+lo+' and '+hi+') to first order: ε = λη · exp((D − α₂/α) λη + (β₂/β) η). Here it keeps the ε² terms too. Three new pieces: E = d²/dc² log ζ, how fast the drift D itself changes when c moves; the hops\' third derivatives (α₃/α = '+cx(S.a3)+', β₃/β = '+cx(S.b3)+'); and the cross term: rung 22 put λη for ε inside its own exponent, here the first-order ε goes back in. In all: log ε = log(λη) + b₂η + (b₃ − b₂²/2)η² + (D − a₂)ε + (½E − a₃ + a₂²/2)ε², a₂ = α₂/α, a₃ = α₃/α, b₂ = β₂/β, b₃ = β₃/β. Every derivative comes from power series in c, not from a chain rule written out. On the picture: rung 20\'s circles, the measured rays (amber), and once guessed the first order (dotted grey) and the second order (dashed white).','第 22 級喺複製品嘅分叉 c = '+cz(X.point)+'（'+lo+' 同 '+hi+' 之間）用一階預計成個差：ε = λη · exp((D − α₂/α) λη + (β₂/β) η)。呢度連 ε² 嗰幾項都留低。三樣新嘢：E = d²/dc² log ζ，c 郁嘅時候偏差 D 自己變得幾快；跳嘅三階導數（α₃/α = '+cx(S.a3)+'，β₃/β = '+cx(S.b3)+'）；同交叉項：第 22 級喺佢自己個指數入面用 λη 代替 ε，呢度將一階嘅 ε 放返入去。總共：log ε = log(λη) + b₂η + (b₃ − b₂²/2)η² + (D − a₂)ε + (½E − a₃ + a₂²/2)ε²，a₂ = α₂/α，a₃ = α₃/α，b₂ = β₂/β，b₃ = β₃/β。每個導數都係由 c 嘅冪級數計出嚟，唔係手寫連鎖律。圖上：第 20 級嘅圈、量到嘅射線（黃色），估完之後仲有一階（灰色點線）同二階（白色虛線）。');
putHTML(mscg,K.ids.map(function(id){var me=K.guess===id,right=id===S.choices.right,nm=secondName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mscs,'On the biggest circle r the Mandelbrot gap is '+degs(C0.mgap)+'; rung 22\'s first order predicts '+degs(C0.gaps.first)+' (measured / predicted '+fb+'). With the ε² terms, measured / predicted…','喺最大嗰個圈 r，Mandelbrot 嘅差係 '+degs(C0.mgap)+'；第 22 級嘅一階預計 '+degs(C0.gaps.first)+'（量到 / 預計 '+fb+'）。加埋 ε² 嗰幾項，量到 / 預計…');if(!pre){preLater(23,seconds);return;}}else{
var gn=secondName(K.guess);
put(mscs,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+'the second order predicts '+degs(C0.pgap)+' against '+degs(C0.mgap)+' measured: measured / predicted '+fb+' → '+S.big.toFixed(2)+'.',(K.right?'啱：':'唔係「'+gn[1]+'」：')+'二階預計 '+degs(C0.pgap)+'，量到 '+degs(C0.mgap)+'：量到 / 預計 '+fb+' → '+S.big.toFixed(2)+'。');}
secondPlot(S,K.d);
var xl=['r','r/10','r/100','r/10³','r/10⁴'],per=S.circles.map(function(c2,k){return xl[k]+' '+c2.first.toFixed(2)+' → '+c2.ratio.toFixed(2);}),st=S.stages.map(function(q){return q.big.toFixed(2);});
var on=K.d<0?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+xl[K.d]+', measured '+degs(S.circles[K.d].mgap)+', first order '+degs(S.circles[K.d].gaps.first)+', second order '+degs(S.circles[K.d].pgap)+'.','而家：圈 '+xl[K.d]+'，量到 '+degs(S.circles[K.d].mgap)+'，一階 '+degs(S.circles[K.d].gaps.first)+'，二階 '+degs(S.circles[K.d].pgap)+'。'];
put(mscr,'Measured / predicted on each circle, first order → second order: '+per.join(', ')+'. On the plot, as multiples of the Julia gap / r: amber dots measured, dotted grey first order, dashed white second order. Built up on the biggest circle (measured / predicted): first order '+st[0]+', + D\'s drift (E) '+st[1]+', + α₃, β₃ '+st[2]+', + the cross term '+st[3]+'. '+on[0],'每個圈量到 / 預計，一階 → 二階：'+per.join('、')+'。圖上係 Julia 嘅差 / r 嘅倍數：黃點量到，灰色點線一階，白色虛線二階。喺最大嗰個圈一步步加（量到 / 預計）：一階 '+st[0]+'，+ D 嘅偏差（E）'+st[1]+'，+ α₃、β₃ '+st[2]+'，+ 交叉項 '+st[3]+'。'+on[1]);
secondTable(K);}
function reachName(id){return {barely:['Barely further (under 1.5×)','差唔多冇得再遠（少過 1.5 倍）'],two:['About 2× further (1.5–3×)','遠大約 2 倍（1.5–3 倍）'],more:['3× further or more','遠 3 倍或以上'],edge:['All the way to the edge','一直去到邊']}[id];}
function reachAt(o,d){return o.reach===null?'< 0.01':o.toEdge?'≥ '+o.reach:o.reach.toFixed(d||2);}
function reachPlot(X,d){var w=Math.max(280,Math.round(plotW(mrcpl)||360)),h=Math.round(Math.max(200,Math.min(320,0.6*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh,i;
var C=X.circles,E=X.edge,held=C.slice(0,E),XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.95,1.05];
held.forEach(function(c){if(c.r1!==null)vals.push(c.r1);if(c.r2!==null)vals.push(c.r2);});
var lo=Math.floor(Math.min.apply(null,vals)*20)/20,hi=Math.ceil(Math.max.apply(null,vals)*20)/20,Y=function(v){return y1-(y1-y0)*(v-lo)/(hi-lo);};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈量到 / 預計：一階（灰色點線）、二階（白色虛線），5% 帶（黃色），過咗邊（灰色）':'measured / predicted on each circle: first order (dotted grey), second order (dashed white), the 5% band (amber), past the edge (grey)')+'">';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(1.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(0.95)-Y(1.05)).toFixed(1)+'" fill="rgba(245,166,35,.14)"/>';
if(E<C.length){var xe=XS(Math.sqrt(C[E-1].s*C[E].s));s+='<rect x="'+xe.toFixed(1)+'" y="'+y0+'" width="'+(x1-xe).toFixed(1)+'" height="'+(y1-y0)+'" fill="rgba(242,240,234,.08)"/>'+tx(x1-6,y1-8,'past the edge','過咗邊','end');}
var step=hi-lo>0.3?0.1:0.05;
for(var v=Math.ceil(lo/step-1e-9)*step;v<=hi+1e-9;v+=step)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,v.toFixed(2),v.toFixed(2),'end');
s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(1).toFixed(1)+'" y2="'+Y(1).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'measured / predicted','量到 / 預計','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
[['r1','#9a97a3','2 4',X.first],['r2','#f2f0ea','6 4',X.second]].forEach(function(o){var pts=held.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="2" stroke-dasharray="'+o[2]+'"/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]).toFixed(1)+'" r="4" fill="'+o[1]+'" stroke="#0b0b10" stroke-width="2"/>';});
if(o[3].reach!==null&&!o[3].toEdge)s+='<line x1="'+XS(o[3].reach).toFixed(1)+'" x2="'+XS(o[3].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mrcpl,s+'</svg>');}
function thirdName(id){return {nearer:['Nearer in (under 0.8× as far)','近啲（少過 0.8 倍咁遠）'],same:['About the same place (0.8–1.25×)','差唔多同一個地方（0.8–1.25 倍）'],further:['Further out (1.25× or more)','再遠啲（1.25 倍或以上）']}[id];}
function thirdPlot(T,d){var w=Math.max(280,Math.round(plotW(mthpl)||360)),h=Math.round(Math.max(200,Math.min(320,0.6*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=T.circles,E=T.edge,held=C.slice(0,E),XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.95,1.05];
held.forEach(function(c){['r2','r3','rs'].forEach(function(k){if(c[k]!==null)vals.push(c[k]);});});
var lo=Math.max(0.7,Math.floor(Math.min.apply(null,vals)*20)/20),hi=Math.min(1.3,Math.ceil(Math.max.apply(null,vals)*20)/20),Y=function(v){return y1-(y1-y0)*(v-lo)/(hi-lo);};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈量到 / 預計：二階（灰色點線）、三階（白色虛線）、解出（黃色圈），5% 帶（黃色），過咗邊（灰色）':'measured / predicted on each circle: second order (dotted grey), third order (dashed white), solved (amber rings), the 5% band (amber), past the edge (grey)')+'">';
s+='<defs><clipPath id="thClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(1.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(0.95)-Y(1.05)).toFixed(1)+'" fill="rgba(245,166,35,.14)"/>';
if(E<C.length){var xe=XS(Math.sqrt(C[E-1].s*C[E].s));s+='<rect x="'+xe.toFixed(1)+'" y="'+y0+'" width="'+(x1-xe).toFixed(1)+'" height="'+(y1-y0)+'" fill="rgba(242,240,234,.08)"/>'+tx(x1-6,y1-8,'past the edge','過咗邊','end');}
var step=hi-lo>0.3?0.1:0.05;
for(var v=Math.ceil(lo/step-1e-9)*step;v<=hi+1e-9;v+=step)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,v.toFixed(2),v.toFixed(2),'end');
s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(1).toFixed(1)+'" y2="'+Y(1).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'measured / predicted','量到 / 預計','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#thClip)">';
[['r2','#9a97a3','2 4',T.second,'#9a97a3'],['r3','#f2f0ea','6 4',T.third,'#f2f0ea'],['rs','#f5a623','',T.solved,'#0b0b10']].forEach(function(o){var pts=held.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+(o[2]?2:1.5)+'"'+(o[2]?' stroke-dasharray="'+o[2]+'"':'')+'/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]).toFixed(1)+'" r="4" fill="'+o[4]+'" stroke="'+(o[2]?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[3].reach!==null&&!o[3].toEdge)s+='<line x1="'+XS(o[3].reach).toFixed(1)+'" x2="'+XS(o[3].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mthpl,s+'</g></svg>');}
var thirdRows=null;
function thirdRowLanded(){var L2=ex.ladder();if(L2.md===25&&L2.wthird&&L2.wthird.guess!==null)thirdTable(L2.wthird);}
function thirdTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!thirdRows){thirdRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!thirdRows[i]&&M.chainReady(25,p[0],p[1]))thirdRows[i]=M.rowKeep('third',M.wiggleThird(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},wl=function(x){return x===null?'—':x.toFixed(2);};
putRows(mthb,all.map(function(p,i){var T=thirdRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!T)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+reachAt(T.second)+'</td><td class="x">'+reachAt(T.third)+'</td><td>'+wl(T.wall.third)+'</td><td>'+(T.worst*100).toFixed(1)+'%</td></tr>';}));
var next=thirdRows.indexOf(null);
if(next<0){var rg=function(xs,dg){return Math.min.apply(null,xs).toFixed(dg)+'–'+Math.max.apply(null,xs).toFixed(dg);},by=function(n){return thirdRows.filter(function(T){return T.f.n===n;});};
var t2=rg(by(2).map(function(T){return T.third.reach;}),2),t3=rg(by(3).map(function(T){return T.third.reach;}),2),wa=rg(by(2).concat(by(3)).map(function(T){return T.wall.third;}),2),dr=rg(thirdRows.map(function(T){return T.dReach;}),2),wo=(Math.max.apply(null,thirdRows.map(function(T){return T.worst;}))*100).toFixed(1),e4=by(4).every(function(T){return T.third.toEdge;});
put(mthsm,'All 12 copy × fork: the third order leaves 5% at '+t2+' of the copy on the 1/2 forks and '+t3+' on the 1/3 forks'+(e4?', and holds to the edge on the 1/4 forks':'')+'; there |(D − a₂)λη| is '+wa+' (1/e = 0.37). |D| · ε at the reach: '+dr+'. Rung 22\'s equation solved misses by at most '+wo+'% before the edge.','12 個複製品 × 分叉：三階喺 1/2 分叉複製品 '+t2+'、1/3 分叉 '+t3+' 走出 5%'+(e4?'，1/4 分叉一直去到邊':'')+'；嗰度 |(D − a₂)λη| 係 '+wa+'（1/e = 0.37）。去到嘅地方 |D| · ε：'+dr+'。第 22 級條方程解出嚟，喺邊之前最多差 '+wo+'%。');return;}
put(mthsm,'','');
all.forEach(function(p,i){if(!thirdRows[i]&&!preNow)M.chainAsk(25,p[0],p[1],thirdRowLanded);});}
function pastName(id){return {whole:['Still holds, all the way to the whole copy','照樣啱，一直去到成個複製品'],most:['Holds most of the way, leaves at half the copy or further out','大部分都啱，喺複製品一半或者再遠先走出'],soon:['Leaves soon past the edge (before half the copy)','過咗邊唔耐就走出（未到複製品一半）']}[id];}
function pastPlot(V,d){var w=Math.max(280,Math.round(plotW(mpepl)||360)),h=Math.round(Math.max(200,Math.min(320,0.6*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=V.circles,E=V.edge,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.95,1.05];
C.forEach(function(c){['qthird','qsolved'].forEach(function(k){if(c[k]!==null)vals.push(c[k]);});});
var lo=Math.max(0.7,Math.floor(Math.min.apply(null,vals)*20)/20),hi=Math.min(1.3,Math.ceil(Math.max.apply(null,vals)*20)/20),Y=function(v){return y1-(y1-y0)*(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo);};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈量到 / 預計，逐條射線讀：三階（白色虛線）、解出（黃色圈），5% 帶（黃色），第 24 級嘅邊之後（斜紋，而家都讀到）':'measured / predicted on each circle, read ray by ray: third order (dashed white), solved (amber rings), the 5% band (amber), past rung 24\'s edge (hatched, now read)')+'">';
s+='<defs><clipPath id="peClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath><pattern id="peHatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="8" stroke="rgba(242,240,234,.12)" stroke-width="3"/></pattern></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(1.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(0.95)-Y(1.05)).toFixed(1)+'" fill="rgba(245,166,35,.14)"/>';
if(E<C.length){var xe=XS(Math.sqrt(C[E-1].s*C[E].s));s+='<rect x="'+xe.toFixed(1)+'" y="'+y0+'" width="'+(x1-xe).toFixed(1)+'" height="'+(y1-y0)+'" fill="url(#peHatch)"/><line x1="'+xe.toFixed(1)+'" x2="'+xe.toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.45)" stroke-dasharray="2 3"/>'+tx(x1-6,y0+14,'past the edge: now read','過咗邊：而家讀到','end');}
var step=hi-lo>0.3?0.1:0.05;
for(var v=Math.ceil(lo/step-1e-9)*step;v<=hi+1e-9;v+=step)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,v.toFixed(2),v.toFixed(2),'end');
s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(1).toFixed(1)+'" y2="'+Y(1).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'measured / predicted','量到 / 預計','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#peClip)">';
[['qthird','#f2f0ea','6 4',V.reach.third,'#f2f0ea'],['qsolved','#f5a623','',V.reach.solved,'#0b0b10']].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+(o[2]?2:1.5)+'"'+(o[2]?' stroke-dasharray="'+o[2]+'"':'')+'/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]).toFixed(1)+'" r="4" fill="'+o[4]+'" stroke="'+(o[2]?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[3].reach!==null&&!o[3].toEdge)s+='<line x1="'+XS(o[3].reach).toFixed(1)+'" x2="'+XS(o[3].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mpepl,s+'</g></svg>');}
var pastRows=null;
function pastRowLanded(){var L2=ex.ladder();if(L2.md===26&&L2.wpast&&L2.wpast.guess!==null)pastTable(L2.wpast);}
function pastTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!pastRows){pastRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!pastRows[i]&&M.chainReady(26,p[0],p[1]))pastRows[i]=M.rowKeep('past',M.wigglePast(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},pc=function(x){return (x*100).toFixed(1)+'%';};
putRows(mpeb,all.map(function(p,i){var V=pastRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!V)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+(V.edgeSize===null?'—':V.edgeSize)+'</td><td>'+pc(V.worstBefore)+'</td><td>'+(V.edge<V.circles.length?pc(V.worstPast):'—')+'</td><td class="x">'+(V.solved.toEdge?'≥ 1':V.solved.reach.toFixed(2))+'</td></tr>';}));
var next=pastRows.indexOf(null);
if(next<0){var rg=function(xs,dg){return Math.min.apply(null,xs).toFixed(dg)+'–'+Math.max.apply(null,xs).toFixed(dg);},by=function(n){return pastRows.filter(function(V){return V.f.n===n;});},wo=function(n){return rg(by(n).map(function(V){return V.worst*100;}),1);};
var l4=by(4).filter(function(V){return !V.solved.toEdge;}),r4=l4.length?rg(l4.map(function(V){return V.solved.reach;}),2):null,h23=by(2).concat(by(3)).every(function(V){return V.solved.toEdge;});
put(mpesm,'All 12 copy × fork, read ray by ray: the solved equation '+(h23?'holds within 5% to the whole copy':'does not hold to the whole copy')+' on the 1/2 forks (worst '+wo(2)+'%) and the 1/3 forks (worst '+wo(3)+'%)'+(r4?'; on the 1/4 forks it leaves 5% at '+r4+' of the copy'+(l4.length<4?' ('+(4-l4.length)+' of 4 '+(l4.length===3?'holds':'hold')+', just)':''):'')+', worst '+wo(4)+'%. Its miss stays within what it drops on every circle: '+(pastRows.every(function(V){return V.within;})?'yes':'no')+'.','12 個複製品 × 分叉，逐條射線讀：解出嘅方程喺 1/2 分叉（最多差 '+wo(2)+'%）同 1/3 分叉（最多差 '+wo(3)+'%）'+(h23?'一直去到成個複製品都喺 5% 以內':'唔係一直去到成個複製品')+(r4?'；1/4 分叉喺複製品 '+r4+' 走出 5%'+(l4.length<4?'（4 個有 '+(4-l4.length)+' 個啱啱好啱）':''):'')+'，最多差 '+wo(4)+'%。每個圈嘅誤差都唔大過佢掉咗嘅嘢：'+(pastRows.every(function(V){return V.within;})?'係':'唔係')+'。');return;}
put(mpesm,'','');
all.forEach(function(p,i){if(!pastRows[i]&&!preNow)M.chainAsk(26,p[0],p[1],pastRowLanded);});}
var FINE_NAMES={first:['first order','一階'],second:['second order','二階'],third:['third order','三階'],solved:['series pieces solved','級數件解出'],hops:['A whole','A 成條'],ray:['ζ whole','ζ 成條'],whole:['both whole','兩邊成條']};
function fineName(id){return {out:['Further out, by more than 0.05','走遠咗，多過 0.05'],stays:['About the same (within 0.05)','差唔多（0.05 以內）'],'in':['Nearer in, by more than 0.05','近咗，多過 0.05']}[id];}
function finePlot(F,d){var w=Math.max(280,Math.round(plotW(mfnpl)||360)),h=Math.round(Math.max(200,Math.min(320,0.6*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=F.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.95,1.05];
C.forEach(function(c){['qsolved','fsolved','ruler'].forEach(function(k){if(c[k]!==null)vals.push(c[k]);});});
var lo=Math.max(0.7,Math.floor(Math.min.apply(null,vals)*20)/20),hi=Math.min(1.3,Math.ceil(Math.max.apply(null,vals)*20)/20),Y=function(v){return y1-(y1-y0)*(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo);};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈量到 / 預計（級數件解出）：粗尺（黃色圈）、幼尺（白色點），同埋粗尺 / 幼尺（灰色虛線），5% 帶（黃色）':'measured / predicted on each circle (the series pieces solved): the coarse ruler (amber rings), the fine ruler (white dots), and coarse / fine itself (dashed grey), the 5% band (amber)')+'">';
s+='<defs><clipPath id="fnClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(1.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(0.95)-Y(1.05)).toFixed(1)+'" fill="rgba(245,166,35,.14)"/>';
var step=hi-lo>0.3?0.1:0.05;
for(var v=Math.ceil(lo/step-1e-9)*step;v<=hi+1e-9;v+=step)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,v.toFixed(2),v.toFixed(2),'end');
s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(1).toFixed(1)+'" y2="'+Y(1).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'measured / predicted','量到 / 預計','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#fnClip)">';
// [key, stroke, dash, reach (or null), dot fill (null: no dots), width]
[['ruler','#9a97a3','7 4',null,null,1.5],['qsolved','#f5a623','',F.coarse.solved,'#0b0b10',1.5],['fsolved','#f2f0ea','',F.fine.solved,'#f2f0ea',2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"'+(o[2]?' stroke-dasharray="'+o[2]+'"':'')+'/>';
if(o[4])pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]).toFixed(1)+'" r="'+(o[0]==='fsolved'?3:4)+'" fill="'+o[4]+'" stroke="'+(o[0]==='fsolved'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[3]&&o[3].reach!==null&&!o[3].toEdge)s+='<line x1="'+XS(o[3].reach).toFixed(1)+'" x2="'+XS(o[3].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mfnpl,s+'</g></svg>');}
var fineRows=null;
function fineRowLanded(){var L2=ex.ladder();if(L2.md===28&&L2.wfine&&L2.wfine.guess!==null)fineTable(L2.wfine);}
function fineBig(F){return M.FINE_ORDERS.reduce(function(b,k){return Math.abs(F.move[k])>Math.abs(F.move[b])?k:b;},'first');}
function fineTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!fineRows){fineRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!fineRows[i]&&M.fineReady(p[0],p[1]))fineRows[i]=M.rowKeep('fine',M.wiggleFine(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},pc=function(x,dg){return (x*100).toFixed(dg)+'%';},rc=function(r){return r.toEdge?'≥ 1':r.reach===null?'—':r.reach.toFixed(2);},zh=!!window.__zh;
putRows(mfnb,all.map(function(p,i){var F=fineRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!F)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
var b=fineBig(F);
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td class="x">'+pc(F.noise,2)+'</td><td>'+rc(F.coarse.solved)+' → '+rc(F.fine.solved)+'</td><td>'+(zh?FINE_NAMES[b][1]:FINE_NAMES[b][0])+' '+(F.move[b]>=0?'+':'−')+Math.abs(F.move[b]).toFixed(3)+'</td><td>'+pc(F.worst.coarse.whole,1)+' → '+pc(F.worst.fine.whole,4)+'</td></tr>';}));
var next=fineRows.indexOf(null);
if(next<0){var rg=function(xs,dg){return Math.min.apply(null,xs).toFixed(dg)+'–'+Math.max.apply(null,xs).toFixed(dg);},mx=function(f){return Math.max.apply(null,fineRows.map(f));};
var nz=rg(fineRows.map(function(F){return F.noise*100;}),1),bigF=fineRows.reduce(function(a,F){return Math.abs(F.move[fineBig(F)])>Math.abs(a.move[fineBig(a)])?F:a;}),bk=fineBig(bigF),bm=Math.abs(bigF.move[bk]);
var l4=fineRows.filter(function(F){return F.f.n===4&&!F.fine.solved.toEdge;}),r4=l4.length?rg(l4.map(function(F){return F.fine.solved.reach;}),2):null;
var ds=mx(function(F){return Math.abs(F.rate.slope.fine-F.rate.slope.coarse);}),dc=mx(function(F){return Math.abs(F.rate.climb.fine-F.rate.climb.coarse);}),dr=mx(function(F){return Math.abs(F.rate.ratio.fine-F.rate.ratio.coarse);}),wf=mx(function(F){return F.worst.fine.whole;});
var stays=fineRows.every(function(F){return F.choices.right==='stays';});
put(mfnsm,'All 12 copy × fork: the coarse ruler\'s own noise is '+nz+'% at worst. '+(bm<=0.05?'No reach of any order moves by 0.05 of the copy':'A reach moves by more than 0.05 of the copy')+' (the biggest: '+M.pairName(bigF.c).lo.join('/')+' · 1/'+bigF.f.n+'\'s '+FINE_NAMES[bk][0]+', '+M.reachNum(bigF.coarse[bk]).toFixed(2)+' → '+M.reachNum(bigF.fine[bk]).toFixed(2)+')'+(r4?'; the 1/4 forks\' solved equation still leaves 5% at '+r4+' of the copy':'')+'. Rung 20\'s slopes move by '+ds.toFixed(4)+' at most, rung 21\'s climb by '+dc.toFixed(3)+', its measured / predicted by '+dr.toFixed(3)+': '+(stays?'the noise hid no trend and invented none':'look again')+'. What it hid: the whole equation is off by under '+pc(wf,4)+' on the fine ruler.',
'12 個複製品 × 分叉：粗尺自己最多差 '+nz+'%。'+(bm<=0.05?'冇一階嘅去到幾遠郁多過複製品 0.05':'有一階郁多過複製品 0.05')+'（郁得最多：'+M.pairName(bigF.c).lo.join('/')+' · 1/'+bigF.f.n+' 嘅'+FINE_NAMES[bk][1]+'，'+M.reachNum(bigF.coarse[bk]).toFixed(2)+' → '+M.reachNum(bigF.fine[bk]).toFixed(2)+'）'+(r4?'；1/4 分叉嘅解出方程照樣喺複製品 '+r4+' 走出 5%':'')+'。第 20 級嘅斜率最多郁 '+ds.toFixed(4)+'，第 21 級嘅爬升 '+dc.toFixed(3)+'，量到 / 預計 '+dr.toFixed(3)+'：'+(stays?'把尺嘅誤差冇遮住趨勢，亦冇造出趨勢':'要再睇')+'。佢遮住嘅係：幼尺讀，成條方程差唔夠 '+pc(wf,4)+'。');return;}
put(mfnsm,'','');
all.forEach(function(p,i){if(!fineRows[i]&&!preNow)M.chainAsk(28,p[0],p[1],fineRowLanded);});}
function fines(L,pre){var K=L.wfine,F=K.F,i;
for(i=0;i<mfncp.length;i++){var d=mfncp[i].dataset;mfncp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mfnp.length;i++){var e=mfnp[i].dataset;mfnp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mfnd.length;i++)mfnd[i].setAttribute('aria-pressed',String(+mfnd[i].dataset.i===K.d));
var g=K.guess!==null;mfnw.hidden=!K.pending;mfns.hidden=K.pending;mfng.hidden=!F;var sh=!F||!g?(F&&!K.pending||K.pending&&mfnpl._pre?1:0):2;shown(mfnpl,sh);shown(mfnr,sh);shown(mfna,sh);
if(K.pending){put(mfni,'','');if(!mfnpl._pre)putHTML(mfnpl,'');return;}
if(!F){put(mfni,'','');put(mfns,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mfnpl,'');return;}
var CC=F.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return (x*100).toFixed(1)+'%';},sv=F.coarse.solved,np=F.rays.map(M.rayPts).join(', '),cp=F.R.mrays.map(M.rayPts).join(', ');
put(mfni,'Every gap rungs 20–27 measured was read off the Mandelbrot set\'s rays as rung 10 traces them: 8 points a level down to depth 16, then one point every 2% of the depth. A cut on a circle is read off the straight chord between two points, so where they sit far apart the cut is off. Here the same rays round the copy\'s fork c = '+cz(F.point)+' (between '+lo+' and '+hi+') are traced 8 points a level all the way ('+np+' points, against '+cp+'), down past rung 20\'s smallest circle, and every order is read again. On the picture: the circle (amber) and the one |ρ| times smaller (white), the coarse rays (amber), and once guessed the fine rays (dashed white).',
'第 20–27 級量到嘅差，全部係喺 Mandelbrot 射線上面讀，射線係第 10 級咁畫：深度 16 之前每層 8 點，之後每行深度嘅 2% 先有一點。切圈嘅位係喺兩點之間條直線讀，兩點離得遠，切點就唔準。呢度圍住複製品嘅分叉 c = '+cz(F.point)+'（'+lo+' 同 '+hi+' 之間），同一啲射線每層 8 點一直畫落去（'+np+' 點，粗尺 '+cp+' 點），畫過第 20 級最細嘅圈，每一階再讀過。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、粗尺嘅射線（黃色），估完之後仲有幼尺嘅射線（白色虛線）。');
putHTML(mfng,K.ids.map(function(id){var me=K.guess===id,right=id===F.choices.right,nm=fineName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mfns,(sv.toEdge?'The coarse ruler reads rung 22\'s equation, solved with its series pieces, holding within 5% out to the whole copy here (worst '+pc(F.worst.coarse.solved)+').':'The coarse ruler reads rung 22\'s equation, solved with its series pieces, leaving 5% at '+sv.reach.toFixed(2)+' of the copy here (worst '+pc(F.worst.coarse.solved)+').')+' Traced 8 points a level all the way, does that move by more than 0.05 of the copy?',
(sv.toEdge?'粗尺讀，第 22 級條方程用級數件解出，喺呢度一直去到成個複製品都喺 5% 以內（最多差 '+pc(F.worst.coarse.solved)+'）。':'粗尺讀，第 22 級條方程用級數件解出，喺呢度喺複製品 '+sv.reach.toFixed(2)+' 走出 5%（最多差 '+pc(F.worst.coarse.solved)+'）。')+'每層 8 點一直畫落去，會唔會郁多過複製品 0.05？');if(!pre){preLater(28,fines);return;}}else{
var gn=fineName(K.guess),fs=F.fine.solved,mv=F.move.solved,rcE=function(r){return r.toEdge?'the whole copy':r.reach===null?'—':r.reach.toFixed(3);},rcZ=function(r){return r.toEdge?'成個複製品':r.reach===null?'—':r.reach.toFixed(3);};
var orders=M.FINE_ORDERS.map(function(k){return [FINE_NAMES[k][0]+' '+rcE(F.coarse[k])+' → '+rcE(F.fine[k]),FINE_NAMES[k][1]+' '+rcZ(F.coarse[k])+' → '+rcZ(F.fine[k])];});
var worstAt=F.circles.reduce(function(b,c){return c.ruler!==null&&Math.abs(c.ruler-1)>Math.abs(b.ruler-1)?c:b;}),R=F.rate,f4=function(x){return x.toFixed(4);},f3=function(x){return x.toFixed(3);};
var en=(fs.toEdge?'with the fine ruler it holds within 5% to the whole copy':'with the fine ruler it leaves 5% at '+fs.reach.toFixed(3))+' (a move of '+(mv>=0?'+':'−')+Math.abs(mv).toFixed(3)+'; worst '+pc(F.worst.coarse.solved)+' → '+pc(F.worst.fine.solved)+'). The ruler\'s own noise here: '+(F.noise*100).toFixed(2)+'% at worst (on the '+worstAt.s+'× circle). Every order, coarse → fine: '+orders.map(function(o){return o[0];}).join(', ')+'. Rung 27\'s whole equation: '+(F.worst.coarse.whole*100).toFixed(2)+'% → '+(F.worst.fine.whole*100).toFixed(4)+'%. Rung 20\'s slope '+f4(R.slope.coarse)+' → '+f4(R.slope.fine)+', its climb '+f3(R.climb.coarse)+' → '+f3(R.climb.fine)+', rung 21\'s measured / predicted '+f3(R.ratio.coarse)+' → '+f3(R.ratio.fine)+'.';
var zhs=(fs.toEdge?'幼尺讀，一直去到成個複製品都喺 5% 以內':'幼尺讀，喺 '+fs.reach.toFixed(3)+' 走出 5%')+'（郁咗 '+(mv>=0?'+':'−')+Math.abs(mv).toFixed(3)+'；最多差 '+pc(F.worst.coarse.solved)+' → '+pc(F.worst.fine.solved)+'）。呢度把尺自己最多差 '+(F.noise*100).toFixed(2)+'%（喺 '+worstAt.s+' 倍嗰個圈）。每一階，粗 → 幼：'+orders.map(function(o){return o[1];}).join('，')+'。第 27 級成條方程：'+(F.worst.coarse.whole*100).toFixed(2)+'% → '+(F.worst.fine.whole*100).toFixed(4)+'%。第 20 級斜率 '+f4(R.slope.coarse)+' → '+f4(R.slope.fine)+'，爬升 '+f3(R.climb.coarse)+' → '+f3(R.climb.fine)+'，第 21 級量到 / 預計 '+f3(R.ratio.coarse)+' → '+f3(R.ratio.fine)+'。';
put(mfns,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
finePlot(F,K.d);
var f2=function(x){return x===null?'—':x.toFixed(3);},per=F.circles.map(function(c){return c.s+'× '+f2(c.qsolved)+' / '+f2(c.fsolved);}),perZ=F.circles.map(function(c){return c.s+' 倍 '+f2(c.qsolved)+' / '+f2(c.fsolved);});
var C=K.d>=0?F.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy, the coarse ruler reads '+dg(C.mgap)+', the fine one '+dg(C.fgap)+' (coarse / fine '+f2(C.ruler)+'); the series pieces solved predict '+dg(C.solved)+'.','而家：複製品 '+C.s+' 倍嘅圈，粗尺讀 '+dg(C.mgap)+'，幼尺讀 '+dg(C.fgap)+'（粗 / 幼 '+f2(C.ruler)+'）；級數件解出預計 '+dg(C.solved)+'。'];
put(mfnr,'Measured / predicted on each circle (the series pieces solved), coarse / fine ruler: '+per.join(', ')+'. On the plot (log scale): the amber line is measured = predicted, the amber band 5% either side, amber rings the coarse ruler, white dots the fine ruler, dashed grey coarse / fine itself, a short bar where each leaves 5%. '+on[0],'每個圈量到 / 預計（級數件解出），粗尺 / 幼尺：'+perZ.join('，')+'。圖上（log 刻度）：黃線係量到 = 預計，黃色帶係上下 5%，黃色圈係粗尺，白色點係幼尺，灰色虛線係粗 / 幼本身，短棒係各自走出 5% 嘅地方。'+on[1]);
fineTable(K);}
function leaveName(id){return {further:['Further out, by more than 0.1','遠過預計，多過 0.1'],close:['Within 0.1 of it','0.1 以內'],nearer:['Nearer in, by more than 0.1','近過預計，多過 0.1']}[id];}
function leavePlot(Q,d){var w=Math.max(280,Math.round(plotW(mlvpl)||360)),h=Math.round(Math.max(200,Math.min(320,0.6*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.06];
C.forEach(function(c){['pred','meas'].forEach(function(k){if(c[k]!==null)vals.push(c[k]);});});
var hi=Math.min(0.2,Math.ceil(Math.max.apply(null,vals)*50)/50),Y=function(v){return y1-(y1-y0)*Math.max(0,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈解出方程嘅誤差：掉咗嘅項預計（黃色線同圈）、幼尺量到（白色點），5% 線（黃色）':'the solved equation\'s miss on each circle: predicted from the dropped terms (amber line and rings), measured on the fine ruler (white dots), the 5% line (amber)')+'">';
s+='<defs><clipPath id="lvClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(y1-Y(0.05)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
var step=hi>0.1?0.04:0.02;
for(var v=0;v<=hi+1e-9;v+=step)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,Math.round(v*100)+'%',Math.round(v*100)+'%','end');
s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(0.05).toFixed(1)+'" y2="'+Y(0.05).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'miss','誤差','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#lvClip)">';
// [key, stroke, reach, dot fill, dot radius, width]
[['pred','#f5a623',Q.predicted,'#0b0b10',4,1.5],['meas','#f2f0ea',Q.measured,'#f2f0ea',3,2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]).toFixed(1)+'" r="'+o[4]+'" fill="'+o[3]+'" stroke="'+(o[0]==='meas'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[2]&&o[2].reach!==null&&!o[2].toEdge)s+='<line x1="'+XS(o[2].reach).toFixed(1)+'" x2="'+XS(o[2].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mlvpl,s+'</g></svg>');}
var leaveRows=null;
function leaveRowLanded(){var L2=ex.ladder();if(L2.md===29&&L2.wleave&&L2.wleave.guess!==null)leaveTable(L2.wleave);}
function leaveTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!leaveRows){leaveRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!leaveRows[i]&&M.leaveReady(p[0],p[1]))leaveRows[i]=M.rowKeep('leave',M.wiggleLeave(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},pc=function(x){return (x*100).toFixed(1)+'%';},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);};
putRows(mlvb,all.map(function(p,i){var Q=leaveRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+rc(Q.predicted)+'</td><td>'+rc(Q.measured)+'</td><td'+(Math.abs(Q.off)>0.1?' class="x"':'')+'>'+(Q.off>=0?'+':'−')+Math.abs(Q.off).toFixed(2)+'</td><td>'+pc(Q.worst.pred)+' / '+pc(Q.worst.meas)+'</td></tr>';}));
var next=leaveRows.indexOf(null);
if(next<0){var rg=function(xs,dg){return Math.min.apply(null,xs).toFixed(dg)+'–'+Math.max.apply(null,xs).toFixed(dg);},by=function(n){return leaveRows.filter(function(Q){return Q.f.n===n;});};
var h23=by(2).concat(by(3)),said=h23.every(function(Q){return Q.predicted.toEdge;}),did=h23.every(function(Q){return Q.measured.toEdge;}),p4=by(4),pr4=rg(p4.map(function(Q){return M.reachNum(Q.predicted);}),2);
var lm=p4.filter(function(Q){return !Q.measured.toEdge;}),ms4=lm.length?rg(lm.map(function(Q){return Q.measured.reach;}),2):null,near=p4.filter(function(Q){return Math.abs(Q.off)<=0.1;}).length,far=Math.max.apply(null,p4.map(function(Q){return Math.abs(Q.off);}));
put(mlvsm,'All 12 copy × fork: on the 1/2 and 1/3 forks the dropped terms say '+(said?'"holds"':'"leaves"')+' and the solved equation '+(did?'holds':'does not hold')+'. On the 1/4 forks they say it leaves at '+pr4+' of the copy; measured '+(ms4||'—')+(lm.length<4?' ('+(4-lm.length)+' of 4 '+(lm.length===3?'holds':'hold')+')':'')+': '+near+' of 4 within 0.1, the furthest off by '+far.toFixed(2)+'.',
'12 個複製品 × 分叉：1/2 同 1/3 分叉，掉咗嘅項話'+(said?'「企得住」':'「會走」')+'，解出嘅方程'+(did?'真係企得住':'企唔住')+'。1/4 分叉佢哋話喺複製品 '+pr4+' 走；量到 '+(ms4||'—')+(lm.length<4?'（4 個有 '+(4-lm.length)+' 個企得住）':'')+'：4 個有 '+near+' 個喺 0.1 以內，差得最遠 '+far.toFixed(2)+'。');return;}
put(mlvsm,'','');
all.forEach(function(p,i){if(!leaveRows[i]&&!preNow)M.chainAsk(29,p[0],p[1],leaveRowLanded);});}
function finerName(id){return {shrinks:['Shrinks: it was the ruler','收窄：係把尺'],stays:['Stays within 0.1 points: it is the prediction\'s','0.1 個百分點以內唔變：係預計'],grows:['Grows','拉闊']}[id];}
function finerPlot(Q,d){var w=Math.max(280,Math.round(plotW(mfrpl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.06];
C.forEach(function(c){['pred','walk','meas'].forEach(function(k){if(c[k]!==null)vals.push(Math.abs(c[k]-1));});if(c.was.meas!==null)vals.push(Math.abs(c.was.meas-1));});
var hi=Math.min(0.12,Math.ceil(Math.max.apply(null,vals)*50)/50),Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈解出方程嘅誤差，有正負，射線每層 16 點：二階預計（黃色線同圈）、沿射線全部階（黃色虛線）、幼尺量到（白色點），每層 8 點量到（灰色虛線），±5% 線（黃色）':'the solved equation\'s miss on each circle, with its sign, rays 16 points a level: the second order (amber line and rings), all orders on the ray (amber dashed), measured on the fine ruler (white dots), measured on rays 8 points a level (grey dashed), the ±5% lines (amber)')+'">';
s+='<defs><clipPath id="frClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(-0.05)-Y(0.05)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
var step=hi>0.06?0.04:0.02;
for(var v=-hi;v<=hi+1e-9;v+=step){var vv=Math.abs(v)<1e-9?0:v;s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(vv).toFixed(1)+'" y2="'+Y(vv).toFixed(1)+'" stroke="rgba(242,240,234,'+(vv===0?'.45':'.12')+')"/>'+tx(x0-6,Y(vv)+4,(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%',(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%','end');}
[0.05,-0.05].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'miss, with its sign','誤差（有正負）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#frClip)">';
var wp=C.filter(function(c){return c.was.meas!==null;});
s+='<polyline points="'+wp.map(function(c){return XS(c.s).toFixed(1)+','+Y(c.was.meas-1).toFixed(1);}).join(' ')+'" fill="none" stroke="#9a97a3" stroke-width="3" stroke-dasharray="5 4"/>';
var kp=C.filter(function(c){return c.walk!==null;});
s+='<polyline points="'+kp.map(function(c){return XS(c.s).toFixed(1)+','+Y(c.walk-1).toFixed(1);}).join(' ')+'" fill="none" stroke="#f5a623" stroke-width="1.5" stroke-dasharray="2 4"/>';
// [key, stroke, reach, dot fill, dot radius, width]
[['pred','#f5a623',Q.predicted,'#0b0b10',4,1.5],['meas','#f2f0ea',Q.measured,'#f2f0ea',3,2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]-1).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]-1).toFixed(1)+'" r="'+o[4]+'" fill="'+o[3]+'" stroke="'+(o[0]==='meas'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[2]&&o[2].reach!==null&&!o[2].toEdge)s+='<line x1="'+XS(o[2].reach).toFixed(1)+'" x2="'+XS(o[2].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mfrpl,s+'</g></svg>');}
var finerRows=null;
function finerRowLanded(){var L2=ex.ladder();if(L2.md===32&&L2.wfiner&&L2.wfiner.guess!==null)finerTable(L2.wfiner);}
function finerTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!finerRows){finerRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!finerRows[i]&&M.finerReady(p[0],p[1]))finerRows[i]=M.rowKeep('finer',M.wiggleFiner(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);};
putRows(mfrb,all.map(function(p,i){var Q=finerRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td'+(Q.ruler>0.001?' class="x"':'')+'>'+(Q.ruler*100).toFixed(2)+'%</td><td'+(Math.abs(Q.off)>0.05?' class="x"':'')+'>'+rc(Q.predicted)+'</td><td>'+rc(Q.walk)+'</td><td>'+rc(Q.measured)+'</td><td'+(Q.signs<Q.of?' class="x"':'')+'>'+Q.signs+' / '+Q.of+'</td></tr>';}));
var next=finerRows.indexOf(null);
if(next<0){var p4=finerRows.filter(function(Q){return Q.f.n===4;}),sg=finerRows.reduce(function(a,Q){return a+Q.signs;},0),of=finerRows.reduce(function(a,Q){return a+Q.of;},0);
var pr4=p4.map(function(Q){return rc(Q.predicted);}).join(', '),ms4=p4.map(function(Q){return rc(Q.measured);}).join(', '),near=p4.filter(function(Q){return Math.abs(Q.off)<=0.05;}).length,rl=Math.max.apply(null,finerRows.map(function(Q){return Q.ruler;})),ch=Math.max.apply(null,finerRows.map(function(Q){return Q.chord.walk;})),cp=Math.max.apply(null,finerRows.map(function(Q){return Q.chord.whole;}));
put(mfrsm,'All 12 copy × fork, rays 16 points a level: the solved gaps move by at most '+(rl*100).toFixed(2)+'%. The sign stays right on '+sg+' of '+of+' circles past 0.2 of the copy. On the 1/4 forks the second order says '+pr4+'; measured '+ms4+': '+near+' of 4 within 0.05. All orders on the parabola sit up to '+(cp*100).toFixed(2)+' points off the moved points; walked along the ray, up to '+(ch*100).toFixed(3)+'.',
'12 個複製品 × 分叉，射線每層 16 點：解出嘅差最多郁 '+(rl*100).toFixed(2)+'%。複製品 0.2 以外嘅圈，'+of+' 個有 '+sg+' 個正負仍然啱。1/4 分叉二階話 '+pr4+'；量到 '+ms4+'：4 個有 '+near+' 個喺 0.05 以內。拋物線上嘅全部階同推咗嘅點最多差 '+(cp*100).toFixed(2)+' 個百分點；沿射線行，最多 '+(ch*100).toFixed(3)+'。');return;}
put(mfrsm,'','');
all.forEach(function(p,i){if(!finerRows[i]&&!preNow)M.chainAsk(32,p[0],p[1],finerRowLanded);});}
function finers(L,pre){var K=L.wfiner,Q=K.Q,i;
for(i=0;i<mfrcp.length;i++){var d=mfrcp[i].dataset;mfrcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mfrp.length;i++){var e=mfrp[i].dataset;mfrp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mfrd.length;i++)mfrd[i].setAttribute('aria-pressed',String(+mfrd[i].dataset.i===K.d));
var g=K.guess!==null;mfrw.hidden=!K.pending;mfrs.hidden=K.pending;mfrg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&mfrpl._pre?1:0):2;shown(mfrpl,sh);shown(mfrr,sh);shown(mfra,sh);
if(K.pending){put(mfri,'','');if(!mfrpl._pre)putHTML(mfrpl,'');return;}
if(!Q){put(mfri,'','');put(mfrs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mfrpl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return x===null?'—':(x>=0?'+':'−')+Math.abs(x*100).toFixed(2)+'%';},E=Q.edge,pts=function(x){return Math.abs(x*100).toFixed(2);};
put(mfri,'Rung 31 read the Julia rays of c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+') between 8 points a level. Here each is traced 16 points a level, '+Q.levels.join(', ')+' levels deep (8 past the smallest circle), rung 22\'s root solved again on every point, and the solved gaps, the measured miss and rung 31\'s predictions all re-read. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed the finer solved rays (grey dotted) and the same rays moved by e^δ̃ (white dashed).',
'第 31 級喺每層 8 點之間讀 c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間）嘅 Julia 射線。呢度每條每層追 16 點，追 '+Q.levels.join('、')+' 層咁深（過咗最細個圈再多 8 層），第 22 級嘅根每一點再解過，解出嘅差、量到嘅誤差同第 31 級嘅預計全部再讀。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有幼啲嘅解出射線（灰色點線）同乘咗 e^δ̃ 嘅同一啲射線（白色虛線）。');
putHTML(mfrg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=finerName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
var rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(2);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(2)+' 走出 5%';};
if(!g){put(mfrs,'Rung 31\'s second order says '+pc(E.was.pred-1)+' at the copy\'s edge; the fine ruler measured '+pc(E.was.meas-1)+' ('+pts(E.was.pred-E.was.meas)+' points apart), on solved rays read between 8 points a level. Traced 16 points a level, does that difference shrink, stay within 0.1 points, or grow?',
'第 31 級二階話複製品邊係 '+pc(E.was.pred-1)+'；幼尺量到 '+pc(E.was.meas-1)+'（差 '+pts(E.was.pred-E.was.meas)+' 個百分點），解出嘅射線係喺每層 8 點之間讀。每層追 16 點，呢個差會收窄、0.1 個百分點以內唔變，定係拉闊？');if(!pre){preLater(32,finers);return;}}else{
var gn=finerName(K.guess);
var en='at the edge the second order says '+pc(E.pred-1)+', measured '+pc(E.meas-1)+' ('+pts(E.pred-E.meas)+' points apart; it moved by '+Math.abs(Q.choices.move*100).toFixed(3)+'); all orders on the ray '+pc(E.walk-1)+', the moved points '+pc(E.moved-1)+'. The solved gaps moved by at most '+(Q.ruler*100).toFixed(3)+'%. The second order '+rcE(Q.predicted)+', measured it '+rcE(Q.measured)+'; the sign is right on '+Q.signs+' of '+Q.of+' circles past 0.2.';
var zhs='喺個邊二階話 '+pc(E.pred-1)+'，量到 '+pc(E.meas-1)+'（差 '+pts(E.pred-E.meas)+' 個百分點；郁咗 '+Math.abs(Q.choices.move*100).toFixed(3)+'）；沿射線全部階 '+pc(E.walk-1)+'，推咗嘅點 '+pc(E.moved-1)+'。解出嘅差最多郁 '+(Q.ruler*100).toFixed(3)+'%。二階'+rcZ(Q.predicted)+'，量到'+rcZ(Q.measured)+'；0.2 以外 '+Q.of+' 個圈有 '+Q.signs+' 個正負啱。';
put(mfrs,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
finerPlot(Q,K.d);
var per=Q.circles.map(function(c){return c.s+'× '+pc(c.was.meas===null?null:c.was.meas-1)+' / '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.pred===null?null:c.pred-1)+' / '+pc(c.walk===null?null:c.walk-1);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+pc(c.was.meas===null?null:c.was.meas-1)+' / '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.pred===null?null:c.pred-1)+' / '+pc(c.walk===null?null:c.walk-1);});
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: the solved gap is '+dg(C.solved)+' (8 points a level: '+dg(Q.Cv.circles[K.d].solved)+'); the fine ruler measures '+dg(C.fgap)+'.','而家：複製品 '+C.s+' 倍嘅圈：解出嘅差係 '+dg(C.solved)+'（每層 8 點：'+dg(Q.Cv.circles[K.d].solved)+'）；幼尺量到 '+dg(C.fgap)+'。'];
put(mfrr,'The miss on each circle, with its sign, measured 8 a level / measured 16 a level / second order / all orders on the ray: '+per.join(', ')+'. On the plot (log scale): the amber lines are ±5%, the grey dashed line the 8-a-level ruler, white dots the 16-a-level one, amber rings the second order, the amber dotted line all orders on the ray, a short bar where each leaves 5%. '+on[0],'每個圈嘅誤差（有正負），每層 8 點量到 / 每層 16 點量到 / 二階 / 沿射線全部階：'+perZ.join('，')+'。圖上（log 刻度）：黃線係 ±5%，灰色虛線係每層 8 點嘅尺，白色點係每層 16 點嘅尺，黃色圈係二階，黃色點線係沿射線全部階，短棒係各自走出 5% 嘅地方。'+on[1]);
finerTable(K);}
function solvedName(id){return {close:['Within 0.5 points','0.5 個百分點以內'],better:['Closer, but more than 0.5 off','近咗，但仲差超過 0.5'],worse:['No closer','冇近到']}[id];}
function solvedPlot(Q,d){var w=Math.max(280,Math.round(plotW(msvpl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.06];
C.forEach(function(c){['pred','moved','meas'].forEach(function(k){if(c[k]!==null)vals.push(Math.abs(c[k]-1));});});
var hi=Math.min(0.12,Math.ceil(Math.max.apply(null,vals)*50)/50),Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈解出方程嘅誤差，有正負：δ 解入去（黃色線同圈）、加 δ̃ 落個根（灰色虛線）、幼尺量到（白色點），±5% 線（黃色）':'the solved equation\'s miss on each circle, with its sign: δ solved in (amber line and rings), δ̃ added to the root (grey dashed), measured on the fine ruler (white dots), the ±5% lines (amber)')+'">';
s+='<defs><clipPath id="svClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(-0.05)-Y(0.05)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
var step=hi>0.06?0.04:0.02;
for(var v=-hi;v<=hi+1e-9;v+=step){var vv=Math.abs(v)<1e-9?0:v;s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(vv).toFixed(1)+'" y2="'+Y(vv).toFixed(1)+'" stroke="rgba(242,240,234,'+(vv===0?'.45':'.12')+')"/>'+tx(x0-6,Y(vv)+4,(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%',(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%','end');}
[0.05,-0.05].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'miss, with its sign','誤差（有正負）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#svClip)">';
var mp=C.filter(function(c){return c.moved!==null;});
s+='<polyline points="'+mp.map(function(c){return XS(c.s).toFixed(1)+','+Y(c.moved-1).toFixed(1);}).join(' ')+'" fill="none" stroke="#9a97a3" stroke-width="3" stroke-dasharray="5 4"/>';
// [key, stroke, reach, dot fill, dot radius, width]
[['pred','#f5a623',Q.predicted,'#0b0b10',4,1.5],['meas','#f2f0ea',Q.measured,'#f2f0ea',3,2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]-1).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]-1).toFixed(1)+'" r="'+o[4]+'" fill="'+o[3]+'" stroke="'+(o[0]==='meas'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[2]&&o[2].reach!==null&&!o[2].toEdge)s+='<line x1="'+XS(o[2].reach).toFixed(1)+'" x2="'+XS(o[2].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(msvpl,s+'</g></svg>');}
var solvedRows=null;
function solvedRowLanded(){var L2=ex.ladder();if(L2.md===33&&L2.wsolved&&L2.wsolved.guess!==null)solvedTable(L2.wsolved);}
function solvedTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!solvedRows){solvedRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!solvedRows[i]&&M.solvedReady(p[0],p[1]))solvedRows[i]=M.rowKeep('solved',M.wiggleSolved(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);};
putRows(msvb,all.map(function(p,i){var Q=solvedRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+rc(Q.moved)+'</td><td'+(Math.abs(Q.off)>0.05?' class="x"':'')+'>'+rc(Q.predicted)+'</td><td>'+rc(Q.measured)+'</td><td'+(Q.closer?'':' class="x"')+'>'+(Q.closer?(zh?'係':'yes'):(zh?'唔係':'no'))+'</td><td'+(Q.signs<Q.ofSign?' class="x"':'')+'>'+Q.signs+' / '+Q.ofSign+'</td></tr>';}));
var next=solvedRows.indexOf(null);
if(next<0){var p4=solvedRows.filter(function(Q){return Q.f.n===4;}),sg=solvedRows.reduce(function(a,Q){return a+Q.signs;},0),of=solvedRows.reduce(function(a,Q){return a+Q.ofSign;},0),cl=solvedRows.filter(function(Q){return Q.closer;}).length;
var pr4=p4.map(function(Q){return rc(Q.predicted);}).join(', '),ms4=p4.map(function(Q){return rc(Q.measured);}).join(', '),near=p4.filter(function(Q){return Math.abs(Q.off)<=0.05;}).length,lf=solvedRows.reduce(function(a,Q){return a+Q.left;},0),pts=solvedRows.reduce(function(a,Q){return a+Q.of;},0);
put(msvsm,'All 12 copy × fork, δ solved into rung 22\'s equation: Newton settles on '+(pts-lf)+' of '+pts+' points (every one inside the circles). At the edge it lands nearer the measured miss than δ̃ added on '+cl+' of 12. The sign stays right on '+sg+' of '+of+' circles past 0.2 of the copy. On the 1/4 forks it says '+pr4+'; measured '+ms4+': '+near+' of 4 within 0.05.',
'12 個複製品 × 分叉，δ 解入第 22 級嘅方程：Newton 喺 '+pts+' 點入面解到 '+(pts-lf)+' 點（圈入面每一點都解到）。喺個邊，12 個有 '+cl+' 個比加 δ̃ 近量到嘅誤差。複製品 0.2 以外嘅圈，'+of+' 個有 '+sg+' 個正負啱。1/4 分叉佢話 '+pr4+'；量到 '+ms4+'：4 個有 '+near+' 個喺 0.05 以內。');return;}
put(msvsm,'','');
all.forEach(function(p,i){if(!solvedRows[i]&&!preNow)M.chainAsk(33,p[0],p[1],solvedRowLanded);});}
function solveds(L,pre){var K=L.wsolved,Q=K.Q,i;
for(i=0;i<msvcp.length;i++){var d=msvcp[i].dataset;msvcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<msvp.length;i++){var e=msvp[i].dataset;msvp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<msvd.length;i++)msvd[i].setAttribute('aria-pressed',String(+msvd[i].dataset.i===K.d));
var g=K.guess!==null;msvw.hidden=!K.pending;msvs.hidden=K.pending;msvg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&msvpl._pre?1:0):2;shown(msvpl,sh);shown(msvr,sh);shown(msva,sh);
if(K.pending){put(msvi,'','');if(!msvpl._pre)putHTML(msvpl,'');return;}
if(!Q){put(msvi,'','');put(msvs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(msvpl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return x===null?'—':(x>=0?'+':'−')+Math.abs(x*100).toFixed(2)+'%';},E=Q.edge,pts=function(x){return Math.abs(x*100).toFixed(2);};
put(msvi,'Rung 30 put the dropped terms δ back by adding δ̃ = δ / (1 − (D − a₂)ε) to rung 22\'s root: first order in δ. Here rung 22\'s equation X = b₂η + (D − a₂)ε + δ(ε, η) is solved with δ inside it for c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), δ read at the root itself, Newton from rung 22\'s root on every point of rung 32\'s finer rays. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed rung 32\'s solved rays (grey dotted) and the rays solved with δ inside (white dashed).',
'第 30 級將掉咗嘅項 δ 放返入去，係將 δ̃ = δ / (1 − (D − a₂)ε) 加落第 22 級個根：δ 嘅一階。呢度第 22 級嘅方程 X = b₂η + (D − a₂)ε + δ(ε, η) 連 δ 一齊解，c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間），δ 喺個根本身度讀，喺第 32 級幼啲嘅射線每一點由第 22 級嘅根開始用 Newton 解。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有第 32 級嘅解出射線（灰色點線）同連 δ 一齊解出嘅射線（白色虛線）。');
putHTML(msvg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=solvedName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
var rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(2);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(2)+' 走出 5%';};
if(!g){put(msvs,'δ̃ added to rung 22\'s root says '+pc(E.moved-1)+' at the copy\'s edge; the fine ruler measured '+pc(E.meas-1)+' ('+pts(E.moved-E.meas)+' points apart). With δ solved into the equation instead, does the edge land within 0.5 points of the measured, come closer but stay more than 0.5 off, or come no closer?',
'將 δ̃ 加落第 22 級個根，話複製品邊係 '+pc(E.moved-1)+'；幼尺量到 '+pc(E.meas-1)+'（差 '+pts(E.moved-E.meas)+' 個百分點）。改為將 δ 解入個方程，個邊會去到量到嘅 0.5 個百分點以內、近咗但仲差超過 0.5，定係冇近到？');if(!pre){preLater(33,solveds);return;}}else{
var gn=solvedName(K.guess);
var en='at the edge, δ solved in says '+pc(E.pred-1)+', δ̃ added '+pc(E.moved-1)+', measured '+pc(E.meas-1)+' ('+pts(E.pred-E.meas)+' points off, was '+pts(E.moved-E.meas)+'). Newton settled on '+(Q.of-Q.left)+' of '+Q.of+' points. Solved in it '+rcE(Q.predicted)+', measured it '+rcE(Q.measured)+'; the sign is right on '+Q.signs+' of '+Q.ofSign+' circles past 0.2.';
var zhs='喺個邊，δ 解入去話 '+pc(E.pred-1)+'，加 δ̃ '+pc(E.moved-1)+'，量到 '+pc(E.meas-1)+'（差 '+pts(E.pred-E.meas)+' 個百分點，之前 '+pts(E.moved-E.meas)+'）。Newton 喺 '+Q.of+' 點入面解到 '+(Q.of-Q.left)+' 點。解入去'+rcZ(Q.predicted)+'，量到'+rcZ(Q.measured)+'；0.2 以外 '+Q.ofSign+' 個圈有 '+Q.signs+' 個正負啱。';
put(msvs,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
solvedPlot(Q,K.d);
var per=Q.circles.map(function(c){return c.s+'× '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.moved===null?null:c.moved-1)+' / '+pc(c.pred===null?null:c.pred-1);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.moved===null?null:c.moved-1)+' / '+pc(c.pred===null?null:c.pred-1);});
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: rung 32\'s solved gap is '+dg(C.solved)+', solved with δ inside '+dg(C.gap)+'; the fine ruler measures '+dg(C.fgap)+'.','而家：複製品 '+C.s+' 倍嘅圈：第 32 級解出嘅差係 '+dg(C.solved)+'，連 δ 一齊解 '+dg(C.gap)+'；幼尺量到 '+dg(C.fgap)+'。'];
put(msvr,'The miss on each circle, with its sign, measured / δ̃ added / δ solved in: '+per.join(', ')+'. On the plot (log scale): the amber lines are ±5%, white dots the fine ruler, the grey dashed line δ̃ added to the root, amber rings δ solved in, a short bar where each leaves 5%. '+on[0],'每個圈嘅誤差（有正負），量到 / 加 δ̃ / δ 解入去：'+perZ.join('，')+'。圖上（log 刻度）：黃線係 ±5%，白色點係幼尺，灰色虛線係將 δ̃ 加落個根，黃色圈係 δ 解入去，短棒係各自走出 5% 嘅地方。'+on[1]);
solvedTable(K);}
function fourthName(id){return {close:['Within 0.5 points','0.5 個百分點以內'],better:['Closer, but more than 0.5 off','近咗，但仲差超過 0.5'],worse:['No closer','冇近到']}[id];}
function fourthPlot(Q,d){var w=Math.max(280,Math.round(plotW(mfopl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.06];
C.forEach(function(c){['pred','third','meas'].forEach(function(k){if(c[k]!==null)vals.push(Math.abs(c[k]-1));});});
var hi=Math.min(0.12,Math.ceil(Math.max.apply(null,vals)*50)/50),Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈解出方程嘅誤差，有正負：δ 去到四階（黃色線同圈）、δ 去到三階（灰色虛線）、幼尺量到（白色點），±5% 線（黃色）':'the solved equation\'s miss on each circle, with its sign: δ to fourth order (amber line and rings), δ to third order (grey dashed), measured on the fine ruler (white dots), the ±5% lines (amber)')+'">';
s+='<defs><clipPath id="foClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(-0.05)-Y(0.05)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
var step=hi>0.06?0.04:0.02;
for(var v=-hi;v<=hi+1e-9;v+=step){var vv=Math.abs(v)<1e-9?0:v;s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(vv).toFixed(1)+'" y2="'+Y(vv).toFixed(1)+'" stroke="rgba(242,240,234,'+(vv===0?'.45':'.12')+')"/>'+tx(x0-6,Y(vv)+4,(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%',(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%','end');}
[0.05,-0.05].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'miss, with its sign','誤差（有正負）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#foClip)">';
var tp=C.filter(function(c){return c.third!==null;});
s+='<polyline points="'+tp.map(function(c){return XS(c.s).toFixed(1)+','+Y(c.third-1).toFixed(1);}).join(' ')+'" fill="none" stroke="#9a97a3" stroke-width="3" stroke-dasharray="5 4"/>';
// [key, stroke, reach, dot fill, dot radius, width]
[['pred','#f5a623',Q.predicted,'#0b0b10',4,1.5],['meas','#f2f0ea',Q.measured,'#f2f0ea',3,2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]-1).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]-1).toFixed(1)+'" r="'+o[4]+'" fill="'+o[3]+'" stroke="'+(o[0]==='meas'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[2]&&o[2].reach!==null&&!o[2].toEdge)s+='<line x1="'+XS(o[2].reach).toFixed(1)+'" x2="'+XS(o[2].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mfopl,s+'</g></svg>');}
var fourthRows=null;
function fourthRowLanded(){var L2=ex.ladder();if(L2.md===34&&L2.wfourth&&L2.wfourth.guess!==null)fourthTable(L2.wfourth);}
function fourthTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!fourthRows){fourthRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!fourthRows[i]&&M.fourthReady(p[0],p[1]))fourthRows[i]=M.rowKeep('fourth',M.wiggleFourth(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);};
putRows(mfob,all.map(function(p,i){var Q=fourthRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+rc(Q.third)+'</td><td'+(Math.abs(Q.off)>0.05?' class="x"':'')+'>'+rc(Q.predicted)+'</td><td>'+rc(Q.measured)+'</td><td'+(Q.closer?'':' class="x"')+'>'+(Q.closer?(zh?'係':'yes'):(zh?'唔係':'no'))+'</td><td'+(Q.shrinks?'':' class="x"')+'>'+(Q.shrinks?(zh?'係':'yes'):(zh?'唔係':'no'))+' ('+Q.etaRatio.toFixed(2)+' / '+Q.epsRatio.toFixed(2)+')</td><td'+(Q.signs<Q.ofSign?' class="x"':'')+'>'+Q.signs+' / '+Q.ofSign+'</td></tr>';}));
var next=fourthRows.indexOf(null);
if(next<0){var p4=fourthRows.filter(function(Q){return Q.f.n===4;}),sg=fourthRows.reduce(function(a,Q){return a+Q.signs;},0),of=fourthRows.reduce(function(a,Q){return a+Q.ofSign;},0),cl=fourthRows.filter(function(Q){return Q.closer;}).length,sh=fourthRows.filter(function(Q){return Q.shrinks;}).length;
var pr4=p4.map(function(Q){return rc(Q.predicted);}).join(', '),ms4=p4.map(function(Q){return rc(Q.measured);}).join(', '),near=p4.filter(function(Q){return Math.abs(Q.off)<=0.05;}).length,lf=fourthRows.reduce(function(a,Q){return a+Q.left;},0),pts=fourthRows.reduce(function(a,Q){return a+Q.of;},0),inE=fourthRows.filter(function(Q){return Q.choices.right==='close';}).length;
put(mfosm,'All 12 copy × fork, δ carried to fourth order and solved in: Newton settles on '+(pts-lf)+' of '+pts+' points (every one inside the circles). At the edge it lands within 0.5 points of the measured on '+inE+' of 12, nearer than the third order on '+cl+' of 12. δ\'s series still shrinks order by order at the edge on '+sh+' of 12 (the column: worst |h₄η⁴| / |h₃η³| and |Qε⁴| / |Kε³|). The sign stays right on '+sg+' of '+of+' circles past 0.2 of the copy. On the 1/4 forks it says '+pr4+'; measured '+ms4+': '+near+' of 4 within 0.05.',
'12 個複製品 × 分叉，δ 推到四階再解入去：Newton 喺 '+pts+' 點入面解到 '+(pts-lf)+' 點（圈入面每一點都解到）。喺個邊，12 個有 '+inE+' 個去到量到嘅 0.5 個百分點以內，'+cl+' 個比三階近。個邊 δ 嘅級數一階比一階細嘅，12 個有 '+sh+' 個（嗰欄：最大嘅 |h₄η⁴| / |h₃η³| 同 |Qε⁴| / |Kε³|）。複製品 0.2 以外嘅圈，'+of+' 個有 '+sg+' 個正負啱。1/4 分叉佢話 '+pr4+'；量到 '+ms4+'：4 個有 '+near+' 個喺 0.05 以內。');return;}
put(mfosm,'','');
all.forEach(function(p,i){if(!fourthRows[i]&&!preNow)M.chainAsk(34,p[0],p[1],fourthRowLanded);});}
function fourths(L,pre){var K=L.wfourth,Q=K.Q,i;
for(i=0;i<mfocp.length;i++){var d=mfocp[i].dataset;mfocp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mfop.length;i++){var e=mfop[i].dataset;mfop[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mfod.length;i++)mfod[i].setAttribute('aria-pressed',String(+mfod[i].dataset.i===K.d));
var g=K.guess!==null;mfow.hidden=!K.pending;mfos.hidden=K.pending;mfog.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&mfopl._pre?1:0):2;shown(mfopl,sh);shown(mfor,sh);shown(mfoa,sh);
if(K.pending){put(mfoi,'','');if(!mfopl._pre)putHTML(mfopl,'');return;}
if(!Q){put(mfoi,'','');put(mfos,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mfopl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return x===null?'—':(x>=0?'+':'−')+Math.abs(x*100).toFixed(2)+'%';},E=Q.edge,pts=function(x){return Math.abs(x*100).toFixed(2);};
put(mfoi,'Rung 33 solved rung 22\'s equation with the dropped terms δ = h₂η² + h₃η³ + Hε² + Kε³ inside it: a series cut at third order. Here it goes one order further, δ + h₄η⁴ + Qε⁴ (h₄ from β₅, Q from α₅ and d⁴/dc⁴ log ζ), solved in the same way for c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), Newton from rung 33\'s root on every point of rung 32\'s finer rays. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed rung 33\'s rays (grey dotted) and the fourth order\'s (white dashed).',
'第 33 級將掉咗嘅項 δ = h₂η² + h₃η³ + Hε² + Kε³ 解入第 22 級嘅方程：一條去到三階就截斷嘅級數。呢度再推多一階，δ + h₄η⁴ + Qε⁴（h₄ 由 β₅ 嚟，Q 由 α₅ 同 d⁴/dc⁴ log ζ 嚟），用同一個方法解，c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間），喺第 32 級幼啲嘅射線每一點由第 33 級嘅根開始用 Newton。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有第 33 級嘅射線（灰色點線）同四階嘅射線（白色虛線）。');
putHTML(mfog,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=fourthName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
var rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(2);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(2)+' 走出 5%';};
if(!g){put(mfos,'δ cut at third order says '+pc(E.third-1)+' at the copy\'s edge; the fine ruler measured '+pc(E.meas-1)+' ('+pts(E.third-E.meas)+' points apart). With one order more (h₄η⁴ + Qε⁴), does the edge land within 0.5 points of the measured, come closer but stay more than 0.5 off, or come no closer?',
'δ 去到三階截斷，話複製品邊係 '+pc(E.third-1)+'；幼尺量到 '+pc(E.meas-1)+'（差 '+pts(E.third-E.meas)+' 個百分點）。再推多一階（h₄η⁴ + Qε⁴），個邊會去到量到嘅 0.5 個百分點以內、近咗但仲差超過 0.5，定係冇近到？');if(!pre){preLater(34,fourths);return;}}else{
var gn=fourthName(K.guess),f2=function(x){return x.toFixed(2);};
var en='at the edge, the fourth order says '+pc(E.pred-1)+', the third '+pc(E.third-1)+', measured '+pc(E.meas-1)+' ('+pts(E.pred-E.meas)+' points off, was '+pts(E.third-E.meas)+'). At the edge the η series\' fourth term is '+f2(Q.etaRatio)+'× its third and the ε series\' '+f2(Q.epsRatio)+'× (worst ray): '+(Q.shrinks?'both still shrink.':'it does not shrink there, so one order more is not a settled answer.')+' Newton settled on '+(Q.of-Q.left)+' of '+Q.of+' points. The fourth order '+rcE(Q.predicted)+', measured it '+rcE(Q.measured)+'; the sign is right on '+Q.signs+' of '+Q.ofSign+' circles past 0.2.';
var zhs='喺個邊，四階話 '+pc(E.pred-1)+'，三階 '+pc(E.third-1)+'，量到 '+pc(E.meas-1)+'（差 '+pts(E.pred-E.meas)+' 個百分點，之前 '+pts(E.third-E.meas)+'）。喺個邊，η 級數第四項係第三項嘅 '+f2(Q.etaRatio)+' 倍，ε 級數係 '+f2(Q.epsRatio)+' 倍（最差嗰條射線）：'+(Q.shrinks?'兩條都仲收細緊。':'嗰度唔再收細，所以多推一階唔係一個定咗嘅答案。')+'Newton 喺 '+Q.of+' 點入面解到 '+(Q.of-Q.left)+' 點。四階'+rcZ(Q.predicted)+'，量到'+rcZ(Q.measured)+'；0.2 以外 '+Q.ofSign+' 個圈有 '+Q.signs+' 個正負啱。';
put(mfos,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
fourthPlot(Q,K.d);
var per=Q.circles.map(function(c){return c.s+'× '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.third===null?null:c.third-1)+' / '+pc(c.pred===null?null:c.pred-1);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.third===null?null:c.third-1)+' / '+pc(c.pred===null?null:c.pred-1);});
var T=Q.terms.reduce(function(b,t){return !b||t.etaRatio>b.etaRatio?t:b;},null),ex3=function(a){return a.map(function(x){return x.toFixed(3);}).join(', ');};
var tm=T?['δ\'s terms at the edge on that ray: |h₂η²|, |h₃η³|, |h₄η⁴| = '+ex3(T.eta)+'; |Hε²|, |Kε³|, |Qε⁴| = '+ex3(T.eps)+'. ','嗰條射線喺個邊 δ 嘅每一項：|h₂η²|、|h₃η³|、|h₄η⁴| = '+ex3(T.eta)+'；|Hε²|、|Kε³|、|Qε⁴| = '+ex3(T.eps)+'。']:['',''];
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: rung 32\'s solved gap is '+dg(C.solved)+', δ to fourth order solved in '+dg(C.gap)+'; the fine ruler measures '+dg(C.fgap)+'.','而家：複製品 '+C.s+' 倍嘅圈：第 32 級解出嘅差係 '+dg(C.solved)+'，δ 推到四階再解 '+dg(C.gap)+'；幼尺量到 '+dg(C.fgap)+'。'];
put(mfor,'The miss on each circle, with its sign, measured / third order / fourth order: '+per.join(', ')+'. '+tm[0]+'On the plot (log scale): the amber lines are ±5%, white dots the fine ruler, the grey dashed line the third order (rung 33), amber rings the fourth, a short bar where each leaves 5%. '+on[0],'每個圈嘅誤差（有正負），量到 / 三階 / 四階：'+perZ.join('，')+'。'+tm[1]+'圖上（log 刻度）：黃線係 ±5%，白色點係幼尺，灰色虛線係三階（第 33 級），黃色圈係四階，短棒係各自走出 5% 嘅地方。'+on[1]);
fourthTable(K);}
function etaName(id){return {close:['Within 0.5 points','0.5 個百分點以內'],better:['Closer, but more than 0.5 off','近咗，但仲差超過 0.5'],worse:['No closer','冇近到']}[id];}
function etaPlot(Q,d){var w=Math.max(280,Math.round(plotW(mewpl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.06];
C.forEach(function(c){['pred','fourth','meas'].forEach(function(k){if(c[k]!==null)vals.push(Math.abs(c[k]-1));});});
var hi=Math.min(0.12,Math.ceil(Math.max.apply(null,vals)*50)/50),Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈解出方程嘅誤差，有正負：成個 η 嗰邊（黃色線同圈）、δ 去到四階（灰色虛線）、幼尺量到（白色點），±5% 線（黃色）':'the solved equation\'s miss on each circle, with its sign: the η side whole (amber line and rings), δ to fourth order (grey dashed), measured on the fine ruler (white dots), the ±5% lines (amber)')+'">';
s+='<defs><clipPath id="etClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(-0.05)-Y(0.05)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
var step=hi>0.06?0.04:0.02;
for(var v=-hi;v<=hi+1e-9;v+=step){var vv=Math.abs(v)<1e-9?0:v;s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(vv).toFixed(1)+'" y2="'+Y(vv).toFixed(1)+'" stroke="rgba(242,240,234,'+(vv===0?'.45':'.12')+')"/>'+tx(x0-6,Y(vv)+4,(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%',(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%','end');}
[0.05,-0.05].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'miss, with its sign','誤差（有正負）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#etClip)">';
var tp=C.filter(function(c){return c.fourth!==null;});
s+='<polyline points="'+tp.map(function(c){return XS(c.s).toFixed(1)+','+Y(c.fourth-1).toFixed(1);}).join(' ')+'" fill="none" stroke="#9a97a3" stroke-width="3" stroke-dasharray="5 4"/>';
// [key, stroke, reach, dot fill, dot radius, width]
[['pred','#f5a623',Q.predicted,'#0b0b10',4,1.5],['meas','#f2f0ea',Q.measured,'#f2f0ea',3,2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]-1).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]-1).toFixed(1)+'" r="'+o[4]+'" fill="'+o[3]+'" stroke="'+(o[0]==='meas'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[2]&&o[2].reach!==null&&!o[2].toEdge)s+='<line x1="'+XS(o[2].reach).toFixed(1)+'" x2="'+XS(o[2].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mewpl,s+'</g></svg>');}
var etaRows=null;
function etaRowLanded(){var L2=ex.ladder();if(L2.md===35&&L2.weta&&L2.weta.guess!==null)etaTable(L2.weta);}
function etaTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!etaRows){etaRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!etaRows[i]&&M.etaReady(p[0],p[1]))etaRows[i]=M.rowKeep('eta',M.wiggleEta(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);};
putRows(mewb,all.map(function(p,i){var Q=etaRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+rc(Q.fourth)+'</td><td'+(Math.abs(Q.off)>0.05?' class="x"':'')+'>'+rc(Q.predicted)+'</td><td>'+rc(Q.measured)+'</td><td'+(Q.closer?'':' class="x"')+'>'+(Q.closer?(zh?'係':'yes'):(zh?'唔係':'no'))+'</td><td'+(Q.shrinks?'':' class="x"')+'>'+(Q.shrinks?(zh?'係':'yes'):(zh?'唔係':'no'))+' ('+Math.round(Q.seriesMiss*100)+'% / '+Q.epsRatio.toFixed(2)+')</td><td'+(Q.signs<Q.ofSign?' class="x"':'')+'>'+Q.signs+' / '+Q.ofSign+'</td></tr>';}));
var next=etaRows.indexOf(null);
if(next<0){var p4=etaRows.filter(function(Q){return Q.f.n===4;}),sg=etaRows.reduce(function(a,Q){return a+Q.signs;},0),of=etaRows.reduce(function(a,Q){return a+Q.ofSign;},0),cl=etaRows.filter(function(Q){return Q.closer;}).length,sh=etaRows.filter(function(Q){return Q.shrinks;}).length;
var pr4=p4.map(function(Q){return rc(Q.predicted);}).join(', '),ms4=p4.map(function(Q){return rc(Q.measured);}).join(', '),near=p4.filter(function(Q){return Math.abs(Q.off)<=0.05;}).length,lf=etaRows.reduce(function(a,Q){return a+Q.left;},0),pts=etaRows.reduce(function(a,Q){return a+Q.of;},0),inE=etaRows.filter(function(Q){return Q.choices.right==='close';}).length;
put(mewsm,'All 12 copy × fork, the η side whole and solved in: Newton settles on '+(pts-lf)+' of '+pts+' points (every one inside the circles). At the edge it lands within 0.5 points of the measured on '+inE+' of 12, nearer than the fourth order on '+cl+' of 12. The ε series still shrinks at the edge on '+sh+' of 12 (the column: how far rung 34\'s η series sits from the whole η side, and the worst |Qε⁴| / |Kε³|). The sign stays right on '+sg+' of '+of+' circles past 0.2 of the copy. On the 1/4 forks it says '+pr4+'; measured '+ms4+': '+near+' of 4 within 0.05.',
'12 個複製品 × 分叉，成個 η 嗰邊照計再解入去：Newton 喺 '+pts+' 點入面解到 '+(pts-lf)+' 點（圈入面每一點都解到）。喺個邊，12 個有 '+inE+' 個去到量到嘅 0.5 個百分點以內，'+cl+' 個比四階近。個邊 ε 級數仲收細緊嘅，12 個有 '+sh+' 個（嗰欄：第 34 級嘅 η 級數同成個 η 嗰邊差幾多，同最大嘅 |Qε⁴| / |Kε³|）。複製品 0.2 以外嘅圈，'+of+' 個有 '+sg+' 個正負啱。1/4 分叉佢話 '+pr4+'；量到 '+ms4+'：4 個有 '+near+' 個喺 0.05 以內。');return;}
put(mewsm,'','');
all.forEach(function(p,i){if(!etaRows[i]&&!preNow)M.chainAsk(35,p[0],p[1],etaRowLanded);});}
function etas(L,pre){var K=L.weta,Q=K.Q,i;
for(i=0;i<mewcp.length;i++){var d=mewcp[i].dataset;mewcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mewp.length;i++){var e=mewp[i].dataset;mewp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mewd.length;i++)mewd[i].setAttribute('aria-pressed',String(+mewd[i].dataset.i===K.d));
var g=K.guess!==null;meww.hidden=!K.pending;mews.hidden=K.pending;mewg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&mewpl._pre?1:0):2;shown(mewpl,sh);shown(mewr,sh);shown(mewa,sh);
if(K.pending){put(mewi,'','');if(!mewpl._pre)putHTML(mewpl,'');return;}
if(!Q){put(mewi,'','');put(mews,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mewpl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return x===null?'—':(x>=0?'+':'−')+Math.abs(x*100).toFixed(2)+'%';},E=Q.edge,pts=function(x){return Math.abs(x*100).toFixed(2);};
put(mewi,'Rung 34 carried δ to fourth order; its η half, h₂η² + h₃η³ + h₄η⁴, is the series of log(ζ₀ / βη) − b₂η, ζ₀ = f_c^{L−1}(c + η) − w, and at the copy\'s edge that series no longer shrinks. Here the η half is read whole: log(ζ₀ / βη) exactly at each ray point (ζ₀ as an offset from c\'s own orbit; the log\'s branch followed along the ray from its tip), the ε half kept at fourth order (Hε² + Kε³ + Qε⁴), solved for c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), Newton from rung 34\'s root on every point of rung 32\'s finer rays. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed rung 34\'s rays (grey dotted) and the η-whole rays (white dashed).',
'第 34 級將 δ 推到四階；佢 η 嗰半，h₂η² + h₃η³ + h₄η⁴，係 log(ζ₀ / βη) − b₂η 嘅級數，ζ₀ = f_c^{L−1}(c + η) − w，而喺複製品邊嗰條級數唔再收細。呢度 η 嗰半成個照計：喺每一個射線點將 log(ζ₀ / βη) 計準（ζ₀ 當係 c 自己條軌道嘅偏移；log 嘅分支由射線個尖開始沿住射線跟），ε 嗰半照舊去到四階（Hε² + Kε³ + Qε⁴），c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間），喺第 32 級幼啲嘅射線每一點由第 34 級嘅根開始用 Newton。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有第 34 級嘅射線（灰色點線）同成個 η 嗰邊嘅射線（白色虛線）。');

putHTML(mewg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=etaName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
var rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(2);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(2)+' 走出 5%';};
if(!g){put(mews,'δ to fourth order says '+pc(E.fourth-1)+' at the copy\'s edge; the fine ruler measured '+pc(E.meas-1)+' ('+pts(E.fourth-E.meas)+' points apart), but there the η series\' fourth term outgrows its third. With the η side whole, log(ζ₀ / βη) read exactly, does the edge land within 0.5 points of the measured, come closer but stay more than 0.5 off, or come no closer?',
'δ 推到四階，話複製品邊係 '+pc(E.fourth-1)+'；幼尺量到 '+pc(E.meas-1)+'（差 '+pts(E.fourth-E.meas)+' 個百分點），不過嗰度 η 級數第四項大過第三項。成個 η 嗰邊照計（log(ζ₀ / βη) 計準），個邊會去到量到嘅 0.5 個百分點以內、近咗但仲差超過 0.5，定係冇近到？');if(!pre){preLater(35,etas);return;}}else{
var gn=etaName(K.guess),f2=function(x){return x.toFixed(2);};
var en='at the edge, with the η side whole it says '+pc(E.pred-1)+', the fourth order '+pc(E.fourth-1)+', measured '+pc(E.meas-1)+' ('+pts(E.pred-E.meas)+' points off, was '+pts(E.fourth-E.meas)+'). There rung 34\'s η series sits '+Math.round(Q.seriesMiss*100)+'% off the whole η side (worst ray); the ε series\' fourth term is '+f2(Q.epsRatio)+'× its third: '+(Q.shrinks?'it still shrinks.':'it does not shrink there.')+' Newton settled on '+(Q.of-Q.left)+' of '+Q.of+' points. The η side whole '+rcE(Q.predicted)+', measured it '+rcE(Q.measured)+'; the sign is right on '+Q.signs+' of '+Q.ofSign+' circles past 0.2.';
var zhs='喺個邊，成個 η 嗰邊照計話 '+pc(E.pred-1)+'，四階 '+pc(E.fourth-1)+'，量到 '+pc(E.meas-1)+'（差 '+pts(E.pred-E.meas)+' 個百分點，之前 '+pts(E.fourth-E.meas)+'）。嗰度第 34 級嘅 η 級數同成個 η 嗰邊差 '+Math.round(Q.seriesMiss*100)+'%（最差嗰條射線）；ε 級數第四項係第三項嘅 '+f2(Q.epsRatio)+' 倍：'+(Q.shrinks?'仲收細緊。':'嗰度唔再收細。')+'Newton 喺 '+Q.of+' 點入面解到 '+(Q.of-Q.left)+' 點。成個 η 嗰邊'+rcZ(Q.predicted)+'，量到'+rcZ(Q.measured)+'；0.2 以外 '+Q.ofSign+' 個圈有 '+Q.signs+' 個正負啱。';
put(mews,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
etaPlot(Q,K.d);
var per=Q.circles.map(function(c){return c.s+'× '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.fourth===null?null:c.fourth-1)+' / '+pc(c.pred===null?null:c.pred-1);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.fourth===null?null:c.fourth-1)+' / '+pc(c.pred===null?null:c.pred-1);});
var T=Q.terms.reduce(function(b,t){return !b||t.miss>b.miss?t:b;},null),e3=function(x){return x.toFixed(3);};
var tm=T?['The η side at the edge on that ray, beyond b₂η: whole |log(ζ₀ / βη) − b₂η| = '+e3(T.whole)+', rung 34\'s series |h₂η² + h₃η³ + h₄η⁴| = '+e3(T.series)+'. ','嗰條射線喺個邊嘅 η 嗰邊（b₂η 以外）：成個 |log(ζ₀ / βη) − b₂η| = '+e3(T.whole)+'，第 34 級嘅級數 |h₂η² + h₃η³ + h₄η⁴| = '+e3(T.series)+'。']:['',''];
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: rung 32\'s solved gap is '+dg(C.solved)+', the η side whole solved in '+dg(C.gap)+'; the fine ruler measures '+dg(C.fgap)+'.','而家：複製品 '+C.s+' 倍嘅圈：第 32 級解出嘅差係 '+dg(C.solved)+'，成個 η 嗰邊照計再解 '+dg(C.gap)+'；幼尺量到 '+dg(C.fgap)+'。'];
put(mewr,'The miss on each circle, with its sign, measured / fourth order / η side whole: '+per.join(', ')+'. '+tm[0]+'On the plot (log scale): the amber lines are ±5%, white dots the fine ruler, the grey dashed line the fourth order (rung 34), amber rings the η side whole, a short bar where each leaves 5%. '+on[0],'每個圈嘅誤差（有正負），量到 / 四階 / 成個 η 嗰邊：'+perZ.join('，')+'。'+tm[1]+'圖上（log 刻度）：黃線係 ±5%，白色點係幼尺，灰色虛線係四階（第 34 級），黃色圈係成個 η 嗰邊，短棒係各自走出 5% 嘅地方。'+on[1]);
etaTable(K);}
function epsName(id){return {under:['Under 0.05 points','跌到 0.05 以下'],stays:['Stays over 0.05, no bigger','仲多過 0.05，冇大到'],grows:['Grows','變大']}[id];}
function epsPlot(Q,d){var w=Math.max(280,Math.round(plotW(meppl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},hi=0.15,Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈預測減量到（百分點，有正負）：成個 η 嗰邊（灰色虛線）、兩邊都成個（黃色線同圈），±0.05 線（黃色），幼尺自己嘅 ±0.13（白色虛線）':'each circle\'s prediction minus the measured, in points, with its sign: the η side whole (grey dashed), both sides whole (amber line and rings), the ±0.05 lines (amber), the fine ruler\'s own ±0.13 (white dashed)')+'">';
s+='<defs><clipPath id="epClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(-0.05)-Y(0.05)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
[-0.1,0,0.1].forEach(function(v){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,'+(v===0?'.45':'.12')+')"/>'+tx(x0-6,Y(v)+4,(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1),(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(1),'end');});
[0.05,-0.05].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';});
[0.13,-0.13].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f2f0ea" stroke-dasharray="3 5"/>';});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'predicted − measured, points','預測減量到（百分點）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#epClip)">';
var off=function(c,k){return c[k]===null||c.meas===null?null:(c[k]-c.meas)*100;};
var tp=C.filter(function(c){return off(c,'eta')!==null;});
s+='<polyline points="'+tp.map(function(c){return XS(c.s).toFixed(1)+','+Y(off(c,'eta')).toFixed(1);}).join(' ')+'" fill="none" stroke="#9a97a3" stroke-width="3" stroke-dasharray="5 4"/>';
var pp=C.filter(function(c){return off(c,'pred')!==null;});
s+='<polyline points="'+pp.map(function(c){return XS(c.s).toFixed(1)+','+Y(off(c,'pred')).toFixed(1);}).join(' ')+'" fill="none" stroke="#f5a623" stroke-width="1.5"/>';
pp.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(off(c,'pred')).toFixed(1)+'" r="4" fill="#0b0b10" stroke="#f5a623" stroke-width="2"/>';});
putHTML(meppl,s+'</g></svg>');}
var epsRows=null;
function epsRowLanded(){var L2=ex.ladder();if(L2.md===36&&L2.weps&&L2.weps.guess!==null)epsTable(L2.weps);}
function epsTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!epsRows){epsRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!epsRows[i]&&M.epsReady(p[0],p[1]))epsRows[i]=M.rowKeep('eps',M.wiggleEps(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);},pt=function(x){return (x*100).toFixed(3);};
putRows(mepb,all.map(function(p,i){var Q=epsRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+pt(Q.was)+'</td><td'+(Q.worst>0.0005?' class="x"':'')+'>'+pt(Q.worst)+'</td><td'+(Math.abs(Q.off)>0.05?' class="x"':'')+'>'+rc(Q.predicted)+'</td><td>'+rc(Q.measured)+'</td><td>'+(Q.seriesMiss*100).toFixed(2)+'%</td><td'+(Q.signs<Q.ofSign?' class="x"':'')+'>'+Q.signs+' / '+Q.ofSign+'</td></tr>';}));
var next=epsRows.indexOf(null);
if(next<0){var p4=epsRows.filter(function(Q){return Q.f.n===4;}),sg=epsRows.reduce(function(a,Q){return a+Q.signs;},0),of=epsRows.reduce(function(a,Q){return a+Q.ofSign;},0),un=epsRows.filter(function(Q){return Q.choices.right==='under';}).length,gr=epsRows.filter(function(Q){return Q.choices.right==='grows';}).length;
var pr4=p4.map(function(Q){return rc(Q.predicted);}).join(', '),ms4=p4.map(function(Q){return rc(Q.measured);}).join(', '),near=p4.filter(function(Q){return Math.abs(Q.off)<=0.05;}).length,lf=epsRows.reduce(function(a,Q){return a+Q.left;},0),pts=epsRows.reduce(function(a,Q){return a+Q.of;},0);
var wn=Math.max.apply(null,epsRows.map(function(Q){return Q.worst;})),ww=Math.max.apply(null,epsRows.map(function(Q){return Q.was;}));
put(mepsm,'All 12 copy × fork, both sides whole and solved in: Newton settles on '+(pts-lf)+' of '+pts+' points (every one inside the circles). The worst circle drops under 0.05 points on '+un+' of 12 and grows on '+gr+'; the worst of all is '+pt(wn)+' points (with the η side whole: '+pt(ww)+'), '+(wn<0.0013?'inside':'outside')+' the fine ruler\'s own 0.13%. The sign stays right on '+sg+' of '+of+' circles past 0.2 of the copy. On the 1/4 forks it says '+pr4+'; measured '+ms4+': '+near+' of 4 within 0.05.',
'12 個複製品 × 分叉，兩邊都成個照計再解入去：Newton 喺 '+pts+' 點入面解到 '+(pts-lf)+' 點（圈入面每一點都解到）。最差嗰個圈，12 個有 '+un+' 個跌到 0.05 個百分點以下，'+gr+' 個變大；全部最差係 '+pt(wn)+' 個百分點（成個 η 嗰邊嗰陣：'+pt(ww)+'），'+(wn<0.0013?'喺':'出咗')+'幼尺自己嘅 0.13% '+(wn<0.0013?'以內':'')+'。複製品 0.2 以外嘅圈，'+of+' 個有 '+sg+' 個正負啱。1/4 分叉佢話 '+pr4+'；量到 '+ms4+'：4 個有 '+near+' 個喺 0.05 以內。');return;}
put(mepsm,'','');
all.forEach(function(p,i){if(!epsRows[i]&&!preNow)M.chainAsk(36,p[0],p[1],epsRowLanded);});}
function epss(L,pre){var K=L.weps,Q=K.Q,i;
for(i=0;i<mepcp.length;i++){var d=mepcp[i].dataset;mepcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mepp.length;i++){var e=mepp[i].dataset;mepp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mepd.length;i++)mepd[i].setAttribute('aria-pressed',String(+mepd[i].dataset.i===K.d));
var g=K.guess!==null;mepw.hidden=!K.pending;meps.hidden=K.pending;mepg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&meppl._pre?1:0):2;shown(meppl,sh);shown(mepr,sh);shown(mepa,sh);
if(K.pending){put(mepi,'','');if(!meppl._pre)putHTML(meppl,'');return;}
if(!Q){put(mepi,'','');put(meps,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(meppl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return x===null?'—':(x>=0?'+':'−')+Math.abs(x*100).toFixed(2)+'%';},E=Q.edge,pt=function(x){return (x*100).toFixed(3);};
put(mepi,'Rung 35 read the η side whole and left every circle within 0.11 points of the fine ruler, the ε half still a series: (D − a₂)ε + Hε² + Kε³ + Qε⁴, the series of log(ζ(c + ε) / ζ(c)) − log(A / αε). Here that half is read whole too, at the root itself: c + ε\'s own loop point (Newton), A = f^{L−1}(c + ε) − w(c + ε) from c + ε\'s own hops, ζ(c + ε) from the ray point retraced at c + ε, all as offsets from c\'s own orbits, for c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), Newton from rung 35\'s root on every point of rung 32\'s finer rays. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed rung 35\'s rays (grey dotted) and the rays with both sides whole (white dashed).',
'第 35 級將 η 嗰邊成個照計，每個圈同幼尺都差唔夠 0.11 個百分點，不過 ε 嗰半仲係級數：(D − a₂)ε + Hε² + Kε³ + Qε⁴，即係 log(ζ(c + ε) / ζ(c)) − log(A / αε) 嘅級數。呢度連 ε 嗰半都喺個根度成個照計：c + ε 自己嘅循環點（Newton）、由 c + ε 自己跳出嚟嘅 A = f^{L−1}(c + ε) − w(c + ε)、喺 c + ε 重新拉返嘅射線點計出嚟嘅 ζ(c + ε)，全部當係 c 自己條軌道嘅偏移，c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間），喺第 32 級幼啲嘅射線每一點由第 35 級嘅根開始用 Newton。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有第 35 級嘅射線（灰色點線）同兩邊都成個照計嘅射線（白色虛線）。');
putHTML(mepg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=epsName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
var rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(2);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(2)+' 走出 5%';};
if(!g){put(meps,'With the η side whole, the worst circle of this copy × fork is '+pt(Q.was)+' points off the fine ruler (at the edge: η side whole '+pc(E.eta-1)+', measured '+pc(E.meas-1)+'). With the ε side read whole too, does the worst circle drop under 0.05 points, stay over 0.05 (no bigger), or grow?',
'成個 η 嗰邊照計，呢個複製品 × 分叉最差嗰個圈同幼尺差 '+pt(Q.was)+' 個百分點（個邊：成個 η 嗰邊 '+pc(E.eta-1)+'，量到 '+pc(E.meas-1)+'）。連 ε 嗰邊都成個照計，最差嗰個圈會跌到 0.05 個百分點以下、仲係多過 0.05（冇大到），定係變大？');if(!pre){preLater(36,epss);return;}}else{
var gn=epsName(K.guess),inR=Q.worst<0.0013;
var en='the worst circle is now '+pt(Q.worst)+' points off the fine ruler (was '+pt(Q.was)+' with the η side whole); at the edge both sides whole say '+pc(E.pred-1)+', the η side whole '+pc(E.eta-1)+', measured '+pc(E.meas-1)+'. There rung 35\'s ε series sits '+(Q.seriesMiss*100).toFixed(2)+'% off the whole ε side (worst ray). Rung 28 found the fine ruler itself within 0.13% of rays traced 32 points a level: '+pt(Q.worst)+' points is '+(inR?'inside':'outside')+' that. Newton settled on '+(Q.of-Q.left)+' of '+Q.of+' points. Both sides whole '+rcE(Q.predicted)+', measured it '+rcE(Q.measured)+'; the sign is right on '+Q.signs+' of '+Q.ofSign+' circles past 0.2.';
var zhs='最差嗰個圈而家同幼尺差 '+pt(Q.worst)+' 個百分點（成個 η 嗰邊嗰陣 '+pt(Q.was)+'）；喺個邊，兩邊都成個照計話 '+pc(E.pred-1)+'，成個 η 嗰邊 '+pc(E.eta-1)+'，量到 '+pc(E.meas-1)+'。嗰度第 35 級嘅 ε 級數同成個 ε 嗰邊差 '+(Q.seriesMiss*100).toFixed(2)+'%（最差嗰條射線）。第 28 級搵到幼尺自己同每級 32 點畫嘅射線差唔夠 0.13%：'+pt(Q.worst)+' 個百分點'+(inR?'喺呢個以內':'出咗呢個')+'。Newton 喺 '+Q.of+' 點入面解到 '+(Q.of-Q.left)+' 點。兩邊都成個'+rcZ(Q.predicted)+'，量到'+rcZ(Q.measured)+'；0.2 以外 '+Q.ofSign+' 個圈有 '+Q.signs+' 個正負啱。';
put(meps,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
epsPlot(Q,K.d);
var per=Q.circles.map(function(c){return c.s+'× '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.eta===null?null:c.eta-1)+' / '+pc(c.pred===null?null:c.pred-1);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+pc(c.meas===null?null:c.meas-1)+' / '+pc(c.eta===null?null:c.eta-1)+' / '+pc(c.pred===null?null:c.pred-1);});
var T=Q.terms.reduce(function(b,t){return !b||t.miss>b.miss?t:b;},null),e3=function(x){return x.toFixed(3);};
var tm=T?['The ε side at the edge on that ray: whole |log(ζ(c + ε) / ζ(c)) − log(A / αε)| = '+e3(T.whole)+', rung 35\'s series |(D − a₂)ε + Hε² + Kε³ + Qε⁴| = '+e3(T.series)+'. ','嗰條射線喺個邊嘅 ε 嗰邊：成個 |log(ζ(c + ε) / ζ(c)) − log(A / αε)| = '+e3(T.whole)+'，第 35 級嘅級數 |(D − a₂)ε + Hε² + Kε³ + Qε⁴| = '+e3(T.series)+'。']:['',''];
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: rung 32\'s solved gap is '+dg(C.solved)+', both sides whole solved in '+dg(C.gap)+'; the fine ruler measures '+dg(C.fgap)+'.','而家：複製品 '+C.s+' 倍嘅圈：第 32 級解出嘅差係 '+dg(C.solved)+'，兩邊都成個照計再解 '+dg(C.gap)+'；幼尺量到 '+dg(C.fgap)+'。'];
put(mepr,'The miss on each circle, with its sign, measured / η side whole / both sides whole: '+per.join(', ')+'. '+tm[0]+'On the plot (log scale), each circle\'s prediction minus the measured, in points: the grey dashed line the η side whole (rung 35), amber rings both sides whole; the amber lines ±0.05 points, the white dashed lines ±0.13 (the fine ruler\'s own convergence). '+on[0],'每個圈嘅誤差（有正負），量到 / 成個 η 嗰邊 / 兩邊都成個：'+perZ.join('，')+'。'+tm[1]+'圖上（log 刻度）係每個圈預測減量到，單位百分點：灰色虛線係成個 η 嗰邊（第 35 級），黃色圈係兩邊都成個；黃線係 ±0.05 個百分點，白色虛線係 ±0.13（幼尺自己收斂到幾準）。'+on[1]);
epsTable(K);}
function rulerName(id){return {under:['Under 0.03 points','跌到 0.03 以下'],stays:['Stays over 0.03, no bigger','仲多過 0.03，冇大到'],grows:['Grows','變大']}[id];}
function rulerPlot(Q,d){var w=Math.max(280,Math.round(plotW(mrlpl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},hi=0.12,Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈第 36 級預測減量到（百分點，有正負），三把尺：每級 8 點（灰色虛線）、16 點（黃色線同圈）、32 點（白色虛線同點），±0.03 線（黃色）':'each circle\'s rung 36 prediction minus the measured, in points, with its sign, on three rulers: 8 points a level (grey dashed), 16 (amber line and rings), 32 (white dashed and dots), the ±0.03 lines (amber)')+'">';
s+='<defs><clipPath id="rlClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.03).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(-0.03)-Y(0.03)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
[-0.1,-0.05,0,0.05,0.1].forEach(function(v){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,'+(v===0?'.45':'.12')+')"/>'+tx(x0-6,Y(v)+4,(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2),(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(2),'end');});
[0.03,-0.03].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'predicted − measured, points','預測減量到（百分點）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#rlClip)">';
var off=function(c,S){return c['d'+S]===null?null:c['d'+S]*100;},line=function(S,st,wd,da){var pp=C.filter(function(c){return off(c,S)!==null;});s+='<polyline points="'+pp.map(function(c){return XS(c.s).toFixed(1)+','+Y(off(c,S)).toFixed(1);}).join(' ')+'" fill="none" stroke="'+st+'" stroke-width="'+wd+'"'+(da?' stroke-dasharray="'+da+'"':'')+'/>';return pp;};
line(8,'#9a97a3',3,'5 4');
line(32,'#f2f0ea',1.5,'3 4').forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(off(c,32)).toFixed(1)+'" r="2.5" fill="#f2f0ea"/>';});
line(16,'#f5a623',1.5).forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(off(c,16)).toFixed(1)+'" r="4" fill="#0b0b10" stroke="#f5a623" stroke-width="2"/>';});
putHTML(mrlpl,s+'</g></svg>');}
var rulerRows=null;
function rulerRowLanded(){var L2=ex.ladder();if(L2.md===37&&L2.wruler&&L2.wruler.guess!==null)rulerTable(L2.wruler);}
function rulerPt(x){var v=x*100;return v<0.0005?v.toExponential(1):v.toFixed(3);}
function rulerTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!rulerRows){rulerRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!rulerRows[i]&&M.rulerReady(p[0],p[1]))rulerRows[i]=M.rowKeep('ruler',M.wiggleRuler(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);},pt=rulerPt;
putRows(mrlb,all.map(function(p,i){var Q=rulerRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+pt(Q.worst[8])+'</td><td'+(Q.worst[16]>0.0003?' class="x"':'')+'>'+pt(Q.worst[16])+'</td><td>'+pt(Q.worst[32])+'</td><td'+(Q.move>0.001?' class="x"':'')+'>'+rc(Q.measured[8])+' / '+rc(Q.measured[16])+' / '+rc(Q.measured[32])+'</td><td>'+rc(Q.predicted)+'</td></tr>';}));
var next=rulerRows.indexOf(null);
if(next<0){var mx=function(S){return Math.max.apply(null,rulerRows.map(function(Q){return Q.worst[S];}));},un=rulerRows.filter(function(Q){return Q.choices.right==='under';}).length,mv=Math.max.apply(null,rulerRows.map(function(Q){return Q.move;}));
put(mrlsm,'All 12 copy × fork: against 8 points a level the worst circle of all is '+pt(mx(8))+' points; against 16 a level '+pt(mx(16))+' ('+un+' of 12 under 0.03: the measured rays are rung 36\'s rays point for point); against 32 a level '+pt(mx(32))+', the predicted rays\' own 16-a-level chord. No measured reach moves by more than '+mv.toFixed(4)+' of the copy. The last 0.09 points were the ruler.',
'12 個複製品 × 分叉：對每級 8 點，全部最差嗰個圈係 '+pt(mx(8))+' 個百分點；對每級 16 點係 '+pt(mx(16))+'（12 個有 '+un+' 個喺 0.03 以下：量到嘅射線同第 36 級嘅射線一點一點都一樣）；對每級 32 點係 '+pt(mx(32))+'，即係預測射線自己每級 16 點嘅弦。量到嘅走出 5% 冇一個郁多過複製品嘅 '+mv.toFixed(4)+'。最後嗰 0.09 個百分點係把尺。');return;}
put(mrlsm,'','');
all.forEach(function(p,i){if(!rulerRows[i]&&!preNow)M.chainAsk(37,p[0],p[1],rulerRowLanded);});}
function rulers(L,pre){var K=L.wruler,Q=K.Q,i;
for(i=0;i<mrlcp.length;i++){var d=mrlcp[i].dataset;mrlcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mrlp.length;i++){var e=mrlp[i].dataset;mrlp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mrld.length;i++)mrld[i].setAttribute('aria-pressed',String(+mrld[i].dataset.i===K.d));
var g=K.guess!==null;mrlw.hidden=!K.pending;mrls.hidden=K.pending;mrlg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&mrlpl._pre?1:0):2;shown(mrlpl,sh);shown(mrlr,sh);shown(mrla,sh);
if(K.pending){put(mrli,'','');if(!mrlpl._pre)putHTML(mrlpl,'');return;}
if(!Q){put(mrli,'','');put(mrls,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mrlpl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return x===null?'—':(x>=0?'+':'−')+Math.abs(x*100).toFixed(3);},pt=rulerPt;
put(mrli,'Rung 36 read rung 27\'s whole equation with nothing expanded: its root is the parameter ray\'s own point, so what is left on each circle is two rulers disagreeing. The predicted rays are rung 32\'s Julia rays, 16 points a level, solved through; the measured are rung 28\'s Mandelbrot rays, 8 points a level; each cut is read off the chord between two points. Here the Mandelbrot rays are traced again at 16 and 32 points a level, down to the same inner circle, for c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), and rung 36\'s gaps read against each with the same reader. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed rung 36\'s rays (grey dotted) and the Mandelbrot rays traced 32 points a level (white dashed).',
'第 36 級照住第 27 級成條方程計，乜都冇展開：佢個根就係參數射線自己嗰點，所以每個圈剩低嘅係兩把尺唔夾。預測嘅射線係第 32 級嘅 Julia 射線，每級 16 點，再解過去；量到嘅係第 28 級嘅 Mandelbrot 射線，每級 8 點；每一刀都係由兩點之間嗰條弦讀出嚟。呢度將 Mandelbrot 射線每級再畫 16 點同 32 點，畫到同一個內圈，c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間），用同一個讀法將第 36 級嘅差逐把尺對一次。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有第 36 級嘅射線（灰色點線）同每級 32 點畫嘅 Mandelbrot 射線（白色虛線）。');
putHTML(mrlg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=rulerName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
var rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(3);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(3)+' 走出 5%';};
if(!g){put(mrls,'Rung 36\'s worst circle on this copy × fork is '+pt(Q.worst[8])+' points off the 8-a-level ruler (at '+Q.at[8]+'× the copy). Measured 16 points a level instead of 8, does the worst circle drop under 0.03 points, stay over 0.03 (no bigger), or grow?',
'第 36 級喺呢個複製品 × 分叉最差嗰個圈，同每級 8 點嘅尺差 '+pt(Q.worst[8])+' 個百分點（複製品 '+Q.at[8]+' 倍）。改用每級 16 點嚟量，最差嗰個圈會跌到 0.03 個百分點以下、仲係多過 0.03（冇大到），定係變大？');if(!pre){preLater(37,rulers);return;}}else{
var gn=rulerName(K.guess);
var en='against 16 points a level the worst circle is '+pt(Q.worst[16])+' points (against 8: '+pt(Q.worst[8])+', at '+Q.at[8]+'×; against 32: '+pt(Q.worst[32])+', at '+Q.at[32]+'×). At 16 a level the Mandelbrot rays are rung 36\'s rays point for point (its root at level j / 16 is the parameter ray\'s own point there), so both rulers read the same chords and only Newton\'s digits are left. At 32 a level the measured ray is the finer one, and what shows is the predicted rays\' own 16-a-level chord. Measured, the copy '+rcE(Q.measured[8])+' (8 a level), '+rcE(Q.measured[16])+' (16), '+rcE(Q.measured[32])+' (32); both sides whole '+rcE(Q.predicted)+'. The 16- and 32-a-level traces took '+(Q.ms[16]+Q.ms[32])+' ms.';
var zhs='對每級 16 點，最差嗰個圈係 '+pt(Q.worst[16])+' 個百分點（對每級 8 點：'+pt(Q.worst[8])+'，喺 '+Q.at[8]+' 倍；對每級 32 點：'+pt(Q.worst[32])+'，喺 '+Q.at[32]+' 倍）。每級 16 點嗰陣，Mandelbrot 射線同第 36 級嘅射線一點一點都係同一啲點（佢喺 j / 16 級嘅根就係參數射線自己喺嗰度嘅點），兩把尺讀嘅係同一條弦，剩低嘅只係 Newton 嘅位數。每級 32 點嗰陣，幼啲嗰條係量到嘅射線，見到嘅係預測射線自己每級 16 點嘅弦。量到：每級 8 點'+rcZ(Q.measured[8])+'，16 點'+rcZ(Q.measured[16])+'，32 點'+rcZ(Q.measured[32])+'；兩邊都成個'+rcZ(Q.predicted)+'。每級 16 同 32 點嘅射線用咗 '+(Q.ms[16]+Q.ms[32])+' 毫秒。';
put(mrls,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
rulerPlot(Q,K.d);
var per=Q.circles.map(function(c){return c.s+'× '+pc(c.d8)+' / '+pc(c.d16)+' / '+pc(c.d32);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+pc(c.d8)+' / '+pc(c.d16)+' / '+pc(c.d32);});
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: both sides whole solved in '+dg(C.gap)+'; the Mandelbrot rays measure '+dg(C.g8)+' at 8 points a level, '+dg(C.g16)+' at 16, '+dg(C.g32)+' at 32.','而家：複製品 '+C.s+' 倍嘅圈：兩邊都成個照計再解 '+dg(C.gap)+'；Mandelbrot 射線每級 8 點量到 '+dg(C.g8)+'，16 點 '+dg(C.g16)+'，32 點 '+dg(C.g32)+'。'];
put(mrlr,'Rung 36\'s prediction minus the measured on each circle, in points, 8 / 16 / 32 points a level: '+per.join(', ')+'. On the plot (log scale): the grey dashed line against 8 a level (rung 28\'s ruler), amber rings against 16, white dots against 32; the amber lines ±0.03 points. '+on[0],'第 36 級每個圈預測減量到，單位百分點，每級 8 / 16 / 32 點：'+perZ.join('，')+'。圖上（log 刻度）：灰色虛線係對每級 8 點（第 28 級把尺），黃色圈係對 16 點，白點係對 32 點；黃線係 ±0.03 個百分點。'+on[1]);
rulerTable(K);}
function limitName(id){return {stand:['All nine stand','九個都企得住'],one:['One changes','有一個變'],more:['Two or more change','兩個或以上變']}[id];}
var LIMIT_V={out:['further out','出啲'],stays:['stays','唔郁'],'in':['nearer in','入啲'],further:['further','遠啲'],close:['close','貼近'],nearer:['nearer','近啲'],better:['closer','近咗'],worse:['no closer','冇近到'],shrinks:['shrinks','細咗'],grows:['grows','大咗'],under:['under','跌到以下']};
function limitV(id,zh){var v=LIMIT_V[id]||[id,id];return zh?v[1]:v[0];}
function limitPt(x){if(x===null||x===undefined)return '—';var v=x*100;return Math.abs(v)<0.0005?v.toExponential(1):v.toFixed(3);}
function limitPlot(Q,d){var w=Math.max(280,Math.round(plotW(mlmpl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;};
var pts=function(c,j){return c.order?(c.k[j]-1)*100:null;},hi=0.02;
C.forEach(function(c){for(var j=1;j<5;j++){var v=pts(c,j);if(v!==null)hi=Math.max(hi,Math.abs(v)+(j===4?c.bound/c.g[0]*100:0));}});
hi=Math.ceil(hi*1.15*100)/100;
var Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈量到嘅差，對每級 8 點差幾多（百分點，有正負）：每級 16 點（灰色虛線）、32 點（白色虛線）、64 點（白線同點）、極限（黃色圈同誤差棒）':'each circle\'s measured gap against the 8-a-level one, in points, with its sign: 16 points a level (grey dashed), 32 (white dashed), 64 (white line and dots), the limit (amber rings with error bars)')+'">';
s+='<defs><clipPath id="lmClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
[-hi,-hi/2,0,hi/2,hi].forEach(function(v){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,'+(v===0?'.45':'.12')+')"/>'+tx(x0-6,Y(v)+4,(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(3),(v>0?'+':v<0?'−':'')+Math.abs(v).toFixed(3),'end');});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'gap − 8-a-level gap, points','差減每級 8 點嘅差（百分點）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#lmClip)">';
var line=function(j,st,wd,da){var pp=C.filter(function(c){return pts(c,j)!==null;});s+='<polyline points="'+pp.map(function(c){return XS(c.s).toFixed(1)+','+Y(pts(c,j)).toFixed(1);}).join(' ')+'" fill="none" stroke="'+st+'" stroke-width="'+wd+'"'+(da?' stroke-dasharray="'+da+'"':'')+'/>';return pp;};
line(1,'#9a97a3',2,'5 4');line(2,'#f2f0ea',1.2,'3 4');
line(3,'#f2f0ea',1.5).forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(pts(c,3)).toFixed(1)+'" r="2.5" fill="#f2f0ea"/>';});
line(4,'#f5a623',1.5).forEach(function(c){var x=XS(c.s),y=pts(c,4),b=c.bound/c.g[0]*100;s+='<line x1="'+x.toFixed(1)+'" x2="'+x.toFixed(1)+'" y1="'+Y(y+b).toFixed(1)+'" y2="'+Y(y-b).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/><circle cx="'+x.toFixed(1)+'" cy="'+Y(y).toFixed(1)+'" r="4" fill="#0b0b10" stroke="#f5a623" stroke-width="2"/>';});
putHTML(mlmpl,s+'</g></svg>');}
function limitTable(K){var Q=K.Q,zh=!!window.__zh;
putRows(mlmb,M.LIMIT_RUNGS.map(function(md){var a=Q.reads[8][md],b=Q.reads.lim[md],ch=a.right!==b.right;
return '<tr'+(ch?' class="now"':'')+'><td>'+md+'</td><td>'+limitV(a.right,zh)+'</td><td>'+limitV(b.right,zh)+'</td><td>'+limitPt(a.worst)+'</td><td>'+limitPt(b.worst)+(b.at===null?'':' ('+b.at+'×)')+'</td></tr>';}));}
var limitRows=null;
function limitRowLanded(){var L2=ex.ladder();if(L2.md===38&&L2.wlimit&&L2.wlimit.guess!==null)limitAll(L2.wlimit);}
function limitAll(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!limitRows)limitRows=all.map(function(){return null;});
all.forEach(function(p,i){if(!limitRows[i]&&M.limitReady(p[0],p[1]))limitRows[i]=M.rowKeep('limit',M.wiggleLimit(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh;
putRows(mlmab,all.map(function(p,i){var Q=limitRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+Q.order.early.toFixed(2)+' / '+Q.order.late.toFixed(2)+'</td><td>'+limitPt(Q.move)+'</td><td'+(Q.changed.length?' class="x"':'')+'>'+(Q.changed.length?Q.changed.map(function(md){return md+': '+limitV(Q.reads[8][md].right,zh)+' → '+limitV(Q.reads.lim[md].right,zh);}).join(', '):'0')+'</td></tr>';}));
var next=limitRows.indexOf(null);
if(next<0){var n=0,list=[],listZ=[],mono=0,of=0,mv=0;limitRows.forEach(function(Q){n+=Q.changed.length;mono+=Q.order.mono;of+=Q.order.of;mv=Math.max(mv,Q.move);Q.changed.forEach(function(md){var C=M.pairName(Q.c),t=C.lo.join('/')+' · '+C.hi.join('/')+'\'s 1/'+Q.f.n+' fork';list.push('rung '+md+' on '+t+' ('+limitV(Q.reads[8][md].right)+' → '+limitV(Q.reads.lim[md].right)+')');listZ.push('第 '+md+' 級喺 '+C.lo.join('/')+' · '+C.hi.join('/')+' 嘅 1/'+Q.f.n+' 分叉（'+limitV(Q.reads[8][md].right,1)+' → '+limitV(Q.reads.lim[md].right,1)+'）');});});
var tot=limitRows.length*M.LIMIT_RUNGS.length,lo=function(k){return Math.min.apply(null,limitRows.map(function(Q){return Q.order[k];})).toFixed(1);},hi=function(k){return Math.max.apply(null,limitRows.map(function(Q){return Q.order[k];})).toFixed(1);};
put(mlmsm,'All 12 copy × fork, '+tot+' verdicts: '+(tot-n)+' stand against the limit ruler'+(n?'; '+n+' change'+(n>1?'':'s')+': '+list.join(', '):'')+'. The order, measured: p from '+lo('early')+' to '+hi('early')+' (8 → 16 → 32) and '+lo('late')+' to '+hi('late')+' (16 → 32 → 64); '+mono+' of '+of+' circles settle monotonely. No gap moves by more than '+limitPt(mv)+' points between 8 a level and the limit.',
'12 個複製品 × 分叉，'+tot+' 個答案：對極限把尺有 '+(tot-n)+' 個企得住'+(n?'；變咗 '+n+' 個：'+listZ.join('，'):'')+'。量到嘅階：p 由 '+lo('early')+' 到 '+hi('early')+'（8 → 16 → 32）、'+lo('late')+' 到 '+hi('late')+'（16 → 32 → 64）；'+of+' 個圈有 '+mono+' 個單調咁收埋。每級 8 點同極限之間，冇一個差郁多過 '+limitPt(mv)+' 個百分點。');return;}
put(mlmsm,'','');
all.forEach(function(p,i){if(!limitRows[i]&&!preNow)M.chainAsk(38,p[0],p[1],limitRowLanded);});}
function limits(L,pre){var K=L.wlimit,Q=K.Q,i;
for(i=0;i<mlmcp.length;i++){var d=mlmcp[i].dataset;mlmcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mlmp.length;i++){var e=mlmp[i].dataset;mlmp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mlmd.length;i++)mlmd[i].setAttribute('aria-pressed',String(+mlmd[i].dataset.i===K.d));
var g=K.guess!==null;mlmw.hidden=!K.pending;mlms.hidden=K.pending;mlmg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&mlmpl._pre?1:0):2;shown(mlmpl,sh);shown(mlmr,sh);shown(mlma,sh);
if(K.pending){put(mlmi,'','');if(!mlmpl._pre)putHTML(mlmpl,'');return;}
if(!Q){put(mlmi,'','');put(mlms,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mlmpl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pt=limitPt,zh=!!window.__zh;
put(mlmi,'Every rung from 28 to 36 read its measured gaps off a chord ruler: the Mandelbrot set\'s rays traced 8 points a level, each cut read off the straight chord between two points. Here the rays are traced 8, 16, 32 and 64 points a level for c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), each circle\'s gap read off each, the order it converges at measured, and the gap carried to a ruler with no chord. Then the nine rungs\' answers are read again against that limit. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed rung 36\'s rays (grey dotted) and the rays traced 64 points a level (white dashed).',
'第 28 到 36 級，每一級量到嘅差都係由一把弦尺讀出嚟：Mandelbrot 集合嘅射線每級畫 8 點，每一刀由兩點之間嗰條直弦讀。呢度每級畫 8、16、32 同 64 點，c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間），每個圈逐把尺讀一次差，量佢收斂嘅階，再推去一把冇弦嘅尺。然後用呢個極限將九級嘅答案再讀一次。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有第 36 級嘅射線（灰色點線）同每級 64 點畫嘅射線（白色虛線）。');
putHTML(mlmg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=limitName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mlms,'On this copy × fork, rungs 28–36 gave nine answers, each read off the 8-a-level chord ruler. Against a ruler with no chord, do all nine stand, does one change, or do two or more?',
'喺呢個複製品 × 分叉，第 28 到 36 級畀咗九個答案，個個都係由每級 8 點嘅弦尺讀出嚟。換一把冇弦嘅尺，九個都企得住、有一個變，定係兩個或以上變？');if(!pre){preLater(38,limits);return;}}else{
var gn=limitName(K.guess),O=Q.order,n=Q.changed.length;
var chE=n?Q.changed.map(function(md){return 'rung '+md+' ('+limitV(Q.reads[8][md].right)+' → '+limitV(Q.reads.lim[md].right)+', worst circle '+pt(Q.reads[8][md].worst)+' → '+pt(Q.reads.lim[md].worst)+' points)';}).join(', '):'';
var chZ=n?Q.changed.map(function(md){return '第 '+md+' 級（'+limitV(Q.reads[8][md].right,1)+' → '+limitV(Q.reads.lim[md].right,1)+'，最差嘅圈 '+pt(Q.reads[8][md].worst)+' → '+pt(Q.reads.lim[md].worst)+' 個百分點）';}).join('，'):'';
var en=(n?n+' of 9 change'+(n>1?'':'s')+': '+chE+'.':'all nine stand.')+' The order, measured over the 13 circles: the chord\'s change shrinks 2^'+O.early.toFixed(2)+' times per doubling from 8 → 16 → 32, 2^'+O.late.toFixed(2)+' from 16 → 32 → 64; circle by circle '+O.mono+' of '+O.of+' settle monotonely (p '+O.lo.toFixed(2)+' to '+O.hi.toFixed(2)+'), the rest swing with where the points fall. So no single 1/S²: each circle carries its own Richardson step, or the 64-a-level gap with its last swing as the bound. The limit moves a gap at most '+pt(Q.move)+' points from the 8-a-level one, known to '+pt(Q.bound)+'. The 64-a-level trace took '+Q.ms+' ms.';
var zhs=(n?'九個有 '+n+' 個變：'+chZ+'。':'九個都企得住。')+'13 個圈量到嘅階：弦嘅變化每加倍細 2^'+O.early.toFixed(2)+' 倍（8 → 16 → 32）、2^'+O.late.toFixed(2)+' 倍（16 → 32 → 64）；逐個圈睇，'+O.of+' 個有 '+O.mono+' 個單調咁收埋（p '+O.lo.toFixed(2)+' 到 '+O.hi.toFixed(2)+'），其餘跟住啲點落喺邊嚟回擺。所以冇一個 1/S²：每個圈用自己嘅 Richardson，唔係就用每級 64 點嘅差，最後一擺做界。極限令一個差同每級 8 點最多差 '+pt(Q.move)+' 個百分點，準到 '+pt(Q.bound)+'。每級 64 點嘅射線用咗 '+Q.ms+' 毫秒。';
put(mlms,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
limitPlot(Q,K.d);
var pc=function(c,j){return c.order?((c.k[j]>=1?'+':'−')+Math.abs((c.k[j]-1)*100).toFixed(4)):'—';};
var per=Q.circles.map(function(c){return c.s+'× '+pc(c,1)+' / '+pc(c,2)+' / '+pc(c,3)+' / '+pc(c,4);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+pc(c,1)+' / '+pc(c,2)+' / '+pc(c,3)+' / '+pc(c,4);});
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);},po=C&&C.order&&C.order.p!==null?C.order.p.toFixed(2):'—';
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: the Mandelbrot rays measure '+dg(C.g[0])+' at 8 points a level, '+dg(C.g[1])+' at 16, '+dg(C.g[2])+' at 32, '+dg(C.g[3])+' at 64; '+(C.order&&C.order.mono?'its tail settles at p = '+po+', so the limit is '+dg(C.lim)+'.':'its tail swings (p = '+po+'), so the limit is the 64-a-level gap, '+dg(C.lim)+', bounded by the last swing.'),'而家：複製品 '+C.s+' 倍嘅圈：Mandelbrot 射線每級 8 點量到 '+dg(C.g[0])+'，16 點 '+dg(C.g[1])+'，32 點 '+dg(C.g[2])+'，64 點 '+dg(C.g[3])+'；'+(C.order&&C.order.mono?'條尾以 p = '+po+' 收埋，所以極限係 '+dg(C.lim)+'。':'條尾嚟回擺（p = '+po+'），所以極限用每級 64 點嘅差 '+dg(C.lim)+'，最後一擺做界。')];
put(mlmr,'Each circle\'s measured gap minus the 8-a-level one, in points, at 16 / 32 / 64 points a level / the limit: '+per.join(', ')+'. On the plot (log scale): grey dashed 16 a level, white dashed 32, white dots 64, amber rings the limit with its bound. The table: each rung\'s answer and worst circle on the 8-a-level ruler and on the limit (a changed answer in amber); below it all 12 copy × fork. '+on[0],'每個圈量到嘅差減每級 8 點嘅差，單位百分點，每級 16 / 32 / 64 點 / 極限：'+perZ.join('，')+'。圖上（log 刻度）：灰色虛線係每級 16 點，白色虛線 32，白點 64，黃色圈係極限連佢嘅界。個表：每級嘅答案同最差嘅圈，每級 8 點嘅尺對極限（變咗嘅答案用黃色）；下面係全部 12 個複製品 × 分叉。'+on[1]);
limitTable(K);limitAll(K);}
function bothName(id){return {under:['Drops under 0.005','跌到 0.005 以下'],stays:['Stays over 0.005, no bigger','仲多過 0.005，冇大到'],grows:['Grows','大咗']}[id];}
function bothPt(x){if(x===null||x===undefined)return '—';var v=Math.abs(x)*100;return v<0.0005?v.toExponential(1):v.toFixed(3);}
function bothPlot(Q,d){var w=Math.max(280,Math.round(plotW(mbtpl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=72,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[];
C.forEach(function(c){if(c.d!==null)vals.push(Math.abs(c.d)*100);if(c.was!==null)vals.push(Math.abs(c.was)*100);});
var lo=Math.max(-14,Math.floor(Math.log10(Math.max(1e-12,Math.min.apply(null,vals.filter(function(v){return v>0;}).concat([1e-3])))))),hi=-1;
var Y=function(v){var l=Math.log10(Math.max(v,Math.pow(10,lo)));return y1-(y1-y0)*(l-lo)/(hi-lo);};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈預測減量到嘅差（百分點，log 刻度）：第 38 級每級 16 點預測對量到極限（灰色虛線同點），兩邊都去到極限（黃色圈）；黃色虛線係 0.005':'each circle\'s predicted minus measured, in points on a log scale: rung 38\'s 16-a-level predicted against the measured limit (grey dashed line and dots), both sides at their limit (amber rings); the amber dashed line is 0.005')+'">';
s+='<defs><clipPath id="btClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
var stp=hi-lo>6?2:1;for(var e=hi;e>=lo;e-=stp){var lab=e>=-3?String(Math.pow(10,e)):'1e'+e;s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(Math.pow(10,e)).toFixed(1)+'" y2="'+Y(Math.pow(10,e)).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(Math.pow(10,e))+4,lab,lab,'end');}
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(0.005).toFixed(1)+'" y2="'+Y(0.005).toFixed(1)+'" stroke="#f5a623" stroke-dasharray="6 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'|predicted − measured|, points','|預測 − 量到|（百分點）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#btClip)">';
var pw=C.filter(function(c){return c.was!==null;});
s+='<polyline points="'+pw.map(function(c){return XS(c.s).toFixed(1)+','+Y(Math.abs(c.was)*100).toFixed(1);}).join(' ')+'" fill="none" stroke="#9a97a3" stroke-width="2" stroke-dasharray="5 4"/>';
pw.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(Math.abs(c.was)*100).toFixed(1)+'" r="2.5" fill="#9a97a3"/>';});
C.filter(function(c){return c.d!==null;}).forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(Math.abs(c.d)*100).toFixed(1)+'" r="4" fill="#0b0b10" stroke="#f5a623" stroke-width="2"/>';});
putHTML(mbtpl,s+'</g></svg>');}
var bothRows=null;
function bothRowLanded(){var L2=ex.ladder();if(L2.md===39&&L2.wboth&&L2.wboth.guess!==null)bothAll(L2.wboth);}
function bothAll(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!bothRows)bothRows=all.map(function(){return null;});
all.forEach(function(p,i){if(!bothRows[i]&&M.bothReady(p[0],p[1]))bothRows[i]=M.rowKeep('both',M.wiggleBoth(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh;
putRows(mbtab,all.map(function(p,i){var Q=bothRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
var nmA=bothName(Q.choices.right);
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+bothPt(Q.rung38)+'</td><td>'+bothPt(Q.worst)+' ('+Q.at+'×)</td><td>'+Q.order.early.toFixed(2)+' / '+Q.order.late.toFixed(2)+'</td><td>'+(zh?nmA[1]:nmA[0])+'</td></tr>';}));
var next=bothRows.indexOf(null);
if(next<0){var w=0,wb=0,u=0,ms=0;bothRows.forEach(function(Q){w=Math.max(w,Q.worst);wb=Math.max(wb,Q.rung38);ms=Math.max(ms,Q.ms[64]);if(Q.choices.right==='under')u++;});
put(mbtsm,'All 12 copy × fork: with the predicted side at 16 points a level rung 38 left a worst circle up to '+bothPt(wb)+' points; with both rulers at their limit every circle of all 12 is within '+bothPt(w)+' points (under 0.005 on '+u+' of 12). The 64-a-level predicted trace and solve took at most '+ms+' ms per copy × fork, in the Web Worker.',
'12 個複製品 × 分叉：預測嗰邊每級 16 點嗰陣，第 38 級留低最差嘅圈最多 '+bothPt(wb)+' 個百分點；兩把尺都去到極限，12 個嘅每一個圈都喺 '+bothPt(w)+' 個百分點以內（12 個有 '+u+' 個低過 0.005）。每級 64 點嘅預測射線連解，每個複製品 × 分叉最多用 '+ms+' 毫秒，喺 Web Worker 度計。');return;}
put(mbtsm,'','');
all.forEach(function(p,i){if(!bothRows[i]&&!preNow)M.bothAsk(p[0],p[1],bothRowLanded);});}
function boths(L,pre){var K=L.wboth,Q=K.Q,i;
for(i=0;i<mbtcp.length;i++){var d=mbtcp[i].dataset;mbtcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mbtp.length;i++){var e=mbtp[i].dataset;mbtp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mbtd.length;i++)mbtd[i].setAttribute('aria-pressed',String(+mbtd[i].dataset.i===K.d));
var g=K.guess!==null;mbtw.hidden=!K.pending;mbts.hidden=K.pending;mbtg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&mbtpl._pre?1:0):2;shown(mbtpl,sh);shown(mbtr,sh);shown(mbta,sh);
if(K.pending){put(mbti,'','');if(!mbtpl._pre)putHTML(mbtpl,'');return;}
if(!Q){put(mbti,'','');put(mbts,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mbtpl,'');return;}
var lo=Q.C.lo.join('/'),hi=Q.C.hi.join('/'),pt=bothPt,zh=!!window.__zh;
put(mbti,'Rung 38 carried the measured side (the Mandelbrot rays) to a ruler with no chord, but rung 36\'s predicted rays kept their own: rung 32\'s Julia rays, 16 points a level, solved through. Here the predicted side is traced 8, 16, 32 and 64 points a level too for c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), each circle\'s predicted gap read off each, its order measured and carried to no chord, and set against rung 38\'s measured limit. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot rays (amber), and once guessed rung 36\'s rays (grey dotted) and the predicted rays traced 64 points a level (white dashed).',
'第 38 級將量到嗰邊（Mandelbrot 射線）推去一把冇弦嘅尺，但第 36 級預測嘅射線保留自己把尺：第 32 級每級 16 點、再解過去嘅 Julia 射線。呢度預測嗰邊都每級畫 8、16、32 同 64 點，c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間），每個圈逐把尺讀預測嘅差，量佢收斂嘅階，推去冇弦嘅尺，再同第 38 級量到嘅極限比。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有第 36 級嘅射線（灰色點線）同每級 64 點畫嘅預測射線（白色虛線）。');
putHTML(mbtg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=bothName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mbts,'On this copy × fork, rung 38 left rung 36\'s worst circle '+pt(Q.rung38)+' points off ('+Q.wasAt+'× the copy), with the predicted side still read 16 points a level. With both rulers at their limit, does the worst circle drop under 0.005 points, stay over it (no bigger), or grow?',
'喺呢個複製品 × 分叉，預測嗰邊仲係每級 16 點嗰陣，第 38 級留低第 36 級最差嘅圈差 '+pt(Q.rung38)+' 個百分點（複製品 '+Q.wasAt+' 倍）。兩把尺都去到極限，最差嗰個圈會跌到 0.005 以下、仲多過 0.005（冇大到），定係大咗？');if(!pre){preLater(39,boths);return;}}else{
var gn=bothName(K.guess),O=Q.order,pr=Q.perRuler.map(pt);
var en='the worst circle with both rulers at their limit is '+pt(Q.worst)+' points ('+Q.at+'× the copy), from '+pt(Q.rung38)+'. On every ruler the predicted gap is the measured one: 8 / 16 / 32 / 64 points a level differ by at most '+pr.join(' / ')+' points, because the whole equation\'s root at level j / S is the parameter ray\'s own point. So the predicted side converges at the measured side\'s order (2^'+O.early.toFixed(2)+' per doubling 8 → 16 → 32, 2^'+O.late.toFixed(2)+' 16 → 32 → 64; '+O.mono+' of '+O.of+' circles monotone), its 16-a-level chord moves a gap by at most '+pt(Q.move)+' points to the limit, and the two limits agree to Newton\'s digits. Not a miss of the whole equation: rung 36\'s last points were the predicted side\'s chord. The 64-a-level predicted rays took '+Q.ms[64]+' ms in the Web Worker.';
var zhs='兩把尺都去到極限，最差嗰個圈係 '+pt(Q.worst)+' 個百分點（複製品 '+Q.at+' 倍），本來係 '+pt(Q.rung38)+'。每把尺預測嘅差就係量到嘅差：每級 8 / 16 / 32 / 64 點最多差 '+pr.join(' / ')+' 個百分點，因為成條方程喺第 j / S 級嘅根就係參數射線自己嗰點。所以預測嗰邊收斂嘅階就係量到嗰邊嘅（8 → 16 → 32 每加倍 2^'+O.early.toFixed(2)+'，16 → 32 → 64 每加倍 2^'+O.late.toFixed(2)+'；'+O.of+' 個圈有 '+O.mono+' 個單調），佢每級 16 點嘅弦令一個差去到極限最多郁 '+pt(Q.move)+' 個百分點，兩個極限差到得返 Newton 嘅位數。唔係成條方程差咗：第 36 級最後嗰啲百分點係預測嗰邊嘅弦。每級 64 點嘅預測射線喺 Web Worker 用咗 '+Q.ms[64]+' 毫秒。';
put(mbts,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
bothPlot(Q,K.d);
var per=Q.circles.map(function(c){return c.s+'× '+pt(c.was)+' → '+pt(c.d);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+pt(c.was)+' → '+pt(c.d);});
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':(a*180/Math.PI).toFixed(7)+'°';};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: predicted '+C.g.map(dg).join(' / ')+' at 8 / 16 / 32 / 64 points a level, limit '+dg(C.lim)+'; measured '+C.mg.map(dg).join(' / ')+', limit '+dg(C.mlim)+'.','而家：複製品 '+C.s+' 倍嘅圈：預測每級 8 / 16 / 32 / 64 點 '+C.g.map(dg).join(' / ')+'，極限 '+dg(C.lim)+'；量到 '+C.mg.map(dg).join(' / ')+'，極限 '+dg(C.mlim)+'。'];
put(mbtr,'|predicted − measured| on each circle, in points, rung 38 (16-a-level predicted against the measured limit) → both at their limit: '+per.join(', ')+'. On the plot (log scale): grey dashed rung 38, amber rings both limits, the amber dashed line 0.005 points. The table: all 12 copy × fork, filled in as the Web Worker works each out. '+on[0],
'每個圈 |預測 − 量到|，單位百分點，第 38 級（每級 16 點預測對量到極限）→ 兩邊都去到極限：'+perZ.join('，')+'。圖上（log 刻度）：灰色虛線係第 38 級，黃色圈係兩邊嘅極限，黃色虛線係 0.005 個百分點。個表：12 個複製品 × 分叉，Web Worker 計完一個就填一個。'+on[1]);
bothAll(K);}
function curveName(id){return {close:['Within 0.05 of the fine ruler','同幼尺差 0.05 以內'],better:['Closer, still more than 0.05 off','近咗，但仲差多過 0.05'],worse:['No closer','冇近到']}[id];}
function curvePlot(Q,d){var w=Math.max(280,Math.round(plotW(mcvpl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.06];
C.forEach(function(c){['first','pred','meas'].forEach(function(k){if(c[k]!==null)vals.push(Math.abs(c[k]-1));});});
var hi=Math.min(0.12,Math.ceil(Math.max.apply(null,vals)*50)/50),Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈解出方程嘅誤差，有正負：二階預計（黃色線同圈）、第 30 級一階（灰色虛線）、幼尺量到（白色點），±5% 線（黃色）':'the solved equation\'s miss on each circle, with its sign: the second-order prediction (amber line and rings), rung 30\'s first order (grey dashed), measured on the fine ruler (white dots), the ±5% lines (amber)')+'">';
s+='<defs><clipPath id="cvClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(-0.05)-Y(0.05)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
var step=hi>0.06?0.04:0.02;
for(var v=-hi;v<=hi+1e-9;v+=step){var vv=Math.abs(v)<1e-9?0:v;s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(vv).toFixed(1)+'" y2="'+Y(vv).toFixed(1)+'" stroke="rgba(242,240,234,'+(vv===0?'.45':'.12')+')"/>'+tx(x0-6,Y(vv)+4,(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%',(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%','end');}
[0.05,-0.05].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'miss, with its sign','誤差（有正負）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#cvClip)">';
var fp=C.filter(function(c){return c.first!==null;});
s+='<polyline points="'+fp.map(function(c){return XS(c.s).toFixed(1)+','+Y(c.first-1).toFixed(1);}).join(' ')+'" fill="none" stroke="#9a97a3" stroke-width="1.5" stroke-dasharray="5 4"/>';
if(Q.was&&Q.was.reach!==null&&!Q.was.toEdge)s+='<line x1="'+XS(Q.was.reach).toFixed(1)+'" x2="'+XS(Q.was.reach).toFixed(1)+'" y1="'+(y1-10)+'" y2="'+y1+'" stroke="#9a97a3" stroke-width="2"/>';
// [key, stroke, reach, dot fill, dot radius, width]
[['pred','#f5a623',Q.predicted,'#0b0b10',4,1.5],['meas','#f2f0ea',Q.measured,'#f2f0ea',3,2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]-1).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]-1).toFixed(1)+'" r="'+o[4]+'" fill="'+o[3]+'" stroke="'+(o[0]==='meas'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[2]&&o[2].reach!==null&&!o[2].toEdge)s+='<line x1="'+XS(o[2].reach).toFixed(1)+'" x2="'+XS(o[2].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mcvpl,s+'</g></svg>');}
var curveRows=null;
function curveRowLanded(){var L2=ex.ladder();if(L2.md===31&&L2.wcurve&&L2.wcurve.guess!==null)curveTable(L2.wcurve);}
function curveTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!curveRows){curveRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!curveRows[i]&&M.curveReady(p[0],p[1]))curveRows[i]=M.rowKeep('curve',M.wiggleCurve(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);};
putRows(mcvb,all.map(function(p,i){var Q=curveRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td'+(Math.abs(Q.wasOff)>0.05?' class="x"':'')+'>'+rc(Q.was)+'</td><td'+(Math.abs(Q.off)>0.05?' class="x"':'')+'>'+rc(Q.predicted)+'</td><td>'+rc(Q.measured)+'</td><td'+(Q.signs<Q.of?' class="x"':'')+'>'+Q.signs+' / '+Q.of+'</td></tr>';}));
var next=curveRows.indexOf(null);
if(next<0){var p4=curveRows.filter(function(Q){return Q.f.n===4;}),sg=curveRows.reduce(function(a,Q){return a+Q.signs;},0),of=curveRows.reduce(function(a,Q){return a+Q.of;},0);
var pr4=p4.map(function(Q){return rc(Q.predicted);}).join(', '),ms4=p4.map(function(Q){return rc(Q.measured);}).join(', '),near=p4.filter(function(Q){return Math.abs(Q.off)<=0.05;}).length,was=p4.filter(function(Q){return Math.abs(Q.wasOff)<=0.05;}).length,far=Math.max.apply(null,p4.map(function(Q){return Math.abs(Q.off);}));
put(mcvsm,'All 12 copy × fork: the sign stays right on '+sg+' of '+of+' circles past 0.2 of the copy. On the 1/4 forks the second order says '+pr4+'; measured '+ms4+': '+near+' of 4 within 0.05 (rung 30: '+was+' of 4), the furthest off by '+far.toFixed(2)+'.',
'12 個複製品 × 分叉：複製品 0.2 以外嘅圈，'+of+' 個有 '+sg+' 個正負仍然啱。1/4 分叉二階話 '+pr4+'；量到 '+ms4+'：4 個有 '+near+' 個喺 0.05 以內（第 30 級：4 個有 '+was+' 個），差得最遠 '+far.toFixed(2)+'。');return;}
put(mcvsm,'','');
all.forEach(function(p,i){if(!curveRows[i]&&!preNow)M.chainAsk(31,p[0],p[1],curveRowLanded);});}
function curves(L,pre){var K=L.wcurve,Q=K.Q,i;
for(i=0;i<mcvcp.length;i++){var d=mcvcp[i].dataset;mcvcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mcvp.length;i++){var e=mcvp[i].dataset;mcvp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mcvd.length;i++)mcvd[i].setAttribute('aria-pressed',String(+mcvd[i].dataset.i===K.d));
var g=K.guess!==null;mcvw.hidden=!K.pending;mcvs.hidden=K.pending;mcvg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&mcvpl._pre?1:0):2;shown(mcvpl,sh);shown(mcvr,sh);shown(mcva,sh);
if(K.pending){put(mcvi,'','');if(!mcvpl._pre)putHTML(mcvpl,'');return;}
if(!Q){put(mcvi,'','');put(mcvs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mcvpl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return (x>=0?'+':'−')+Math.abs(x*100).toFixed(1)+'%';},pr=Q.predicted,ms=Q.measured,was=Q.was;
put(mcvi,'Rung 30 moved each Julia ray\'s cut of c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+') by the signed dropped terms δ̃, to first order: Im δ̃ − Re δ̃ · dθ/d log r. Here the same move to second order: the stretch Re δ̃ carries the cut along the ray, and the ray\'s winding changes on the way (½θ″a²), so does the stretch (θ′aa′), and the turn is read where the point came from (− b′a). On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed the solved rays (grey dotted) and the same rays moved by e^δ̃ (white dashed): the cut the second order reads.',
'第 30 級將 c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間）每條 Julia 射線嘅切點，用有正負嘅掉咗嘅項 δ̃ 推，一階：Im δ̃ − Re δ̃ · dθ/d log r。呢度同一個推去到二階：拉 Re δ̃ 將切點沿住射線帶走，一路帶，射線嘅捲度會變（½θ″a²），拉本身都會變（θ′aa′），而個轉要喺嗰點原本嘅位置讀（− b′a）。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有解出嘅射線（灰色點線）同乘咗 e^δ̃ 嘅同一啲射線（白色虛線）：二階讀嘅就係呢啲切點。');
putHTML(mcvg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=curveName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
var rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(2);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(2)+' 走出 5%';},sgn=function(x){return (x>=0?'+':'−')+Math.abs(x).toFixed(2);};
if(!g){put(mcvs,'Rung 30, to first order, said rung 22\'s solved equation '+rcE(was)+' here; the fine ruler says it '+rcE(ms)+' ('+sgn(Q.wasOff)+'). With the cut\'s own curvature, does the prediction land within 0.05?',
'第 30 級一階話第 22 級解出嘅方程喺呢度'+rcZ(was)+'；幼尺話佢'+rcZ(ms)+'（'+sgn(Q.wasOff)+'）。加埋切點自己嘅彎，個預計會唔會喺 0.05 以內？');if(!pre){preLater(31,curves);return;}}else{
var gn=curveName(K.guess);
var en='to second order it '+rcE(pr)+' (off by '+sgn(Q.off)+'; rung 30 '+sgn(Q.wasOff)+'); to all orders it '+rcE(Q.whole)+'; measured, it '+rcE(ms)+'. The sign is right on '+Q.signs+' of '+Q.of+' circles past 0.2 of the copy; predicted and measured miss are at most '+(Q.worst*100).toFixed(2)+' points apart.';
var zhs='二階佢'+rcZ(pr)+'（差 '+sgn(Q.off)+'；第 30 級 '+sgn(Q.wasOff)+'）；全部階佢'+rcZ(Q.whole)+'；量到佢'+rcZ(ms)+'。複製品 0.2 以外 '+Q.of+' 個圈有 '+Q.signs+' 個正負啱；預計同量到嘅誤差最多差 '+(Q.worst*100).toFixed(2)+' 個百分點。';
put(mcvs,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
curvePlot(Q,K.d);
var f1=function(x){return x===null?'—':pc(x-1);},per=Q.circles.map(function(c){return c.s+'× '+f1(c.first)+' / '+f1(c.pred)+' / '+f1(c.meas);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+f1(c.first)+' / '+f1(c.pred)+' / '+f1(c.meas);});
var C=K.d>=0?Q.circles[K.d]:null,C1=K.d>=0?Q.G.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);},big=function(ms){return ms?ms.reduce(function(b,m){return Math.abs(m)>Math.abs(b)?m:b;},0):null;},sd=function(m){return m===null?'—':(m<0?'−':'+')+degs(Math.abs(m));};
var add=C&&C.moves&&C1&&C1.moves?big(C.moves.map(function(m,k){return m-C1.moves[k];})):null;
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: the solved gap is '+dg(C.solved)+'; rung 30 moved the offsets by up to '+sd(big(C1.moves))+', the curvature adds up to '+sd(add)+', so the predicted gap is '+dg(C.gap)+'; the fine ruler measures '+dg(C.fgap)+'.','而家：複製品 '+C.s+' 倍嘅圈：解出嘅差係 '+dg(C.solved)+'；第 30 級將偏移推最多 '+sd(big(C1.moves))+'，彎再加最多 '+sd(add)+'，所以預計嘅差係 '+dg(C.gap)+'；幼尺量到 '+dg(C.fgap)+'。'];
put(mcvr,'The miss on each circle, with its sign, rung 30 / second order / measured: '+per.join(', ')+'. On the plot (log scale): the amber lines are ±5%, amber rings the second order, the grey dashed line rung 30, white dots the fine ruler, a short bar where each leaves 5%. '+on[0],'每個圈嘅誤差（有正負），第 30 級 / 二階 / 量到：'+perZ.join('，')+'。圖上（log 刻度）：黃線係 ±5%，黃色圈係二階，灰色虛線係第 30 級，白色點係幼尺，短棒係各自走出 5% 嘅地方。'+on[1]);
curveTable(K);}
function signName(id){return {close:['Within 0.1 of the fine ruler','同幼尺差 0.1 以內'],better:['Closer, still more than 0.1 off','近咗，但仲差多過 0.1'],worse:['No closer','冇近到']}[id];}
function signPlot(Q,d){var w=Math.max(280,Math.round(plotW(msgpl)||360)),h=Math.round(Math.max(220,Math.min(340,0.65*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=Q.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.06];
C.forEach(function(c){['pred','meas'].forEach(function(k){if(c[k]!==null)vals.push(Math.abs(c[k]-1));});});
var hi=Math.min(0.12,Math.ceil(Math.max.apply(null,vals)*50)/50),Y=function(v){return (y0+y1)/2-(y1-y0)/2*Math.max(-hi,Math.min(hi,v))/hi;};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈解出方程嘅誤差，有正負：掉咗嘅項連正負預計（黃色線同圈）、幼尺量到（白色點），±5% 線（黃色）':'the solved equation\'s miss on each circle, with its sign: predicted from the dropped terms with their sign (amber line and rings), measured on the fine ruler (white dots), the ±5% lines (amber)')+'">';
s+='<defs><clipPath id="sgClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(0.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(-0.05)-Y(0.05)).toFixed(1)+'" fill="rgba(245,166,35,.10)"/>';
var step=hi>0.06?0.04:0.02;
for(var v=-hi;v<=hi+1e-9;v+=step){var vv=Math.abs(v)<1e-9?0:v;s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(vv).toFixed(1)+'" y2="'+Y(vv).toFixed(1)+'" stroke="rgba(242,240,234,'+(vv===0?'.45':'.12')+')"/>'+tx(x0-6,Y(vv)+4,(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%',(vv>0?'+':vv<0?'−':'')+Math.round(Math.abs(vv)*100)+'%','end');}
[0.05,-0.05].forEach(function(t){s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(t).toFixed(1)+'" y2="'+Y(t).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';});
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'miss, with its sign','誤差（有正負）','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#sgClip)">';
// [key, stroke, reach, dot fill, dot radius, width]
[['pred','#f5a623',Q.predicted,'#0b0b10',4,1.5],['meas','#f2f0ea',Q.measured,'#f2f0ea',3,2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]-1).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"/>';
pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]-1).toFixed(1)+'" r="'+o[4]+'" fill="'+o[3]+'" stroke="'+(o[0]==='meas'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[2]&&o[2].reach!==null&&!o[2].toEdge)s+='<line x1="'+XS(o[2].reach).toFixed(1)+'" x2="'+XS(o[2].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(msgpl,s+'</g></svg>');}
var signRows=null;
function signRowLanded(){var L2=ex.ladder();if(L2.md===30&&L2.wsign&&L2.wsign.guess!==null)signTable(L2.wsign);}
function signTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!signRows){signRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!signRows[i]&&M.signReady(p[0],p[1]))signRows[i]=M.rowKeep('sign',M.wiggleSign(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh,rc=function(r){return r.toEdge?(zh?'企得住':'holds'):r.reach===null?'—':r.reach.toFixed(2);};
putRows(msgb,all.map(function(p,i){var Q=signRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!Q)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td'+(Math.abs(Q.wasOff)>0.1?' class="x"':'')+'>'+rc(Q.was)+'</td><td'+(Math.abs(Q.off)>0.1?' class="x"':'')+'>'+rc(Q.predicted)+'</td><td>'+rc(Q.measured)+'</td><td'+(Q.signs<Q.of?' class="x"':'')+'>'+Q.signs+' / '+Q.of+'</td></tr>';}));
var next=signRows.indexOf(null);
if(next<0){var p4=signRows.filter(function(Q){return Q.f.n===4;}),sg=signRows.reduce(function(a,Q){return a+Q.signs;},0),of=signRows.reduce(function(a,Q){return a+Q.of;},0);
var pr4=p4.map(function(Q){return rc(Q.predicted);}).join(', '),ms4=p4.map(function(Q){return rc(Q.measured);}).join(', '),near=p4.filter(function(Q){return Math.abs(Q.off)<=0.1;}).length,was=p4.filter(function(Q){return Math.abs(Q.wasOff)<=0.1;}).length,far=Math.max.apply(null,p4.map(function(Q){return Math.abs(Q.off);}));
put(msgsm,'All 12 copy × fork: the sign is right on '+sg+' of '+of+' circles past 0.2 of the copy. On the 1/4 forks the signed prediction says '+pr4+'; measured '+ms4+': '+near+' of 4 within 0.1 (rung 29: '+was+' of 4), the furthest off by '+far.toFixed(2)+'.',
'12 個複製品 × 分叉：複製品 0.2 以外嘅圈，'+of+' 個有 '+sg+' 個正負啱。1/4 分叉有正負嘅預計話 '+pr4+'；量到 '+ms4+'：4 個有 '+near+' 個喺 0.1 以內（第 29 級：4 個有 '+was+' 個），差得最遠 '+far.toFixed(2)+'。');return;}
put(msgsm,'','');
all.forEach(function(p,i){if(!signRows[i]&&!preNow)M.chainAsk(30,p[0],p[1],signRowLanded);});}
function signs(L,pre){var K=L.wsign,Q=K.G,i;
for(i=0;i<msgcp.length;i++){var d=msgcp[i].dataset;msgcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<msgp.length;i++){var e=msgp[i].dataset;msgp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<msgd.length;i++)msgd[i].setAttribute('aria-pressed',String(+msgd[i].dataset.i===K.d));
var g=K.guess!==null;msgw.hidden=!K.pending;msgs.hidden=K.pending;msgg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&msgpl._pre?1:0):2;shown(msgpl,sh);shown(msgr,sh);shown(msga,sh);
if(K.pending){put(msgi,'','');if(!msgpl._pre)putHTML(msgpl,'');return;}
if(!Q){put(msgi,'','');put(msgs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(msgpl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return (x>=0?'+':'−')+Math.abs(x*100).toFixed(1)+'%';},pr=Q.predicted,ms=Q.measured,was=Q.was;
put(msgi,'Rung 29 read the terms rung 22\'s solved equation drops as a size. Here they keep their sign, on every Julia ray of c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), each point mapped through λ and solved: δ is a turn (Im) and a stretch (Re) of ε. Over the equation\'s own slope, δ̃ = δ / (1 − (D − a₂)ε), it moves each ray\'s cut by Im δ̃ − Re δ̃ × the ray\'s winding there; a gap moves by a ray\'s shift on the circle |ρ| times smaller minus its partner\'s on the circle. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed the solved rays (dotted grey) and the same rays moved by δ̃ (dashed white).',
'第 29 級將第 22 級解出嘅方程掉咗嘅項當大細讀。呢度佢哋保留正負，喺 c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間）每條 Julia 射線度讀，每點經 λ 映過去再解：δ 係 ε 嘅一個轉（Im）同一個拉（Re）。除以條方程自己嘅斜率，δ̃ = δ / (1 − (D − a₂)ε)，佢將每條射線嘅切點推 Im δ̃ − Re δ̃ × 條射線喺嗰度嘅捲；一個差就移一條射線喺細 |ρ| 倍嗰個圈嘅移動減佢拍檔喺個圈嘅移動。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有解出嘅射線（灰色點線）同埋推咗 δ̃ 嘅同一啲射線（白色虛線）。');
putHTML(msgg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=signName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
var rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(2);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(2)+' 走出 5%';},sgn=function(x){return (x>=0?'+':'−')+Math.abs(x).toFixed(2);};
if(!g){put(msgs,'Rung 29, from the dropped terms\' size, said rung 22\'s solved equation '+rcE(was)+' here; the fine ruler says it '+rcE(ms)+' ('+sgn(Q.wasOff)+'). With the sign, where does the prediction land?',
'第 29 級用掉咗嘅項嘅大細，話第 22 級解出嘅方程喺呢度'+rcZ(was)+'；幼尺話佢'+rcZ(ms)+'（'+sgn(Q.wasOff)+'）。加埋正負，個預計會落喺邊？');if(!pre){preLater(30,signs);return;}}else{
var gn=signName(K.guess);
var en='with the sign it '+rcE(pr)+' (off by '+sgn(Q.off)+'; rung 29 '+sgn(Q.wasOff)+'); measured, it '+rcE(ms)+'. The sign is right on '+Q.signs+' of '+Q.of+' circles past 0.2 of the copy; predicted and measured miss are at most '+(Q.worst*100).toFixed(2)+' points apart.';
var zhs='加埋正負佢'+rcZ(pr)+'（差 '+sgn(Q.off)+'；第 29 級 '+sgn(Q.wasOff)+'）；量到佢'+rcZ(ms)+'。複製品 0.2 以外 '+Q.of+' 個圈有 '+Q.signs+' 個正負啱；預計同量到嘅誤差最多差 '+(Q.worst*100).toFixed(2)+' 個百分點。';
put(msgs,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
signPlot(Q,K.d);
var f1=function(x){return x===null?'—':pc(x-1);},per=Q.circles.map(function(c){return c.s+'× '+f1(c.pred)+' / '+f1(c.meas);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+f1(c.pred)+' / '+f1(c.meas);});
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);},mv=C&&C.moves?C.moves.reduce(function(b,m){return Math.abs(m)>Math.abs(b)?m:b;},0):null;
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: the solved gap is '+dg(C.solved)+'; the dropped terms move the offsets by up to '+(mv===null?'—':(mv<0?'−':'+')+degs(Math.abs(mv)))+', so the predicted gap is '+dg(C.gap)+'; the fine ruler measures '+dg(C.fgap)+'.','而家：複製品 '+C.s+' 倍嘅圈：解出嘅差係 '+dg(C.solved)+'；掉咗嘅項將偏移推最多 '+(mv===null?'—':(mv<0?'−':'+')+degs(Math.abs(mv)))+'，所以預計嘅差係 '+dg(C.gap)+'；幼尺量到 '+dg(C.fgap)+'。'];
put(msgr,'The miss on each circle, with its sign, predicted / measured: '+per.join(', ')+'. On the plot (log scale): the amber lines are ±5%, amber rings the signed prediction, white dots the fine ruler, a short bar where each leaves 5%. '+on[0],'每個圈嘅誤差（有正負），預計 / 量到：'+perZ.join('，')+'。圖上（log 刻度）：黃線係 ±5%，黃色圈係有正負嘅預計，白色點係幼尺，短棒係各自走出 5% 嘅地方。'+on[1]);
signTable(K);}
function leaves(L,pre){var K=L.wleave,Q=K.L,i;
for(i=0;i<mlvcp.length;i++){var d=mlvcp[i].dataset;mlvcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mlvp.length;i++){var e=mlvp[i].dataset;mlvp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mlvd.length;i++)mlvd[i].setAttribute('aria-pressed',String(+mlvd[i].dataset.i===K.d));
var g=K.guess!==null;mlvw.hidden=!K.pending;mlvs.hidden=K.pending;mlvg.hidden=!Q;var sh=!Q||!g?(Q&&!K.pending||K.pending&&mlvpl._pre?1:0):2;shown(mlvpl,sh);shown(mlvr,sh);shown(mlva,sh);
if(K.pending){put(mlvi,'','');if(!mlvpl._pre)putHTML(mlvpl,'');return;}
if(!Q){put(mlvi,'','');put(mlvs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mlvpl,'');return;}
var CC=Q.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return (x*100).toFixed(1)+'%';},pr=Q.predicted,ms=Q.measured;
put(mlvi,'Rung 26 found rung 22\'s solved equation off by no more than what it drops: h₂η² + h₃η³ from the hops, Hε² + Kε³ from the drift and the hops\' bend. Here those terms are read before any Mandelbrot ray is traced: along the first Julia ray of c = '+cz(Q.point)+' (the copy\'s fork, between '+lo+' and '+hi+'), each point mapped through λ. A gap sets a ray\'s cut on the circle |ρ| times smaller against its partner\'s on the circle, so what can move it is how much the dropped terms differ between those two circles; over the solved gap, that is the predicted miss, and where it reaches 5% is the predicted circle. On the picture: the circle (amber) and the one |ρ| times smaller (white), the Mandelbrot set\'s rays (amber), and once guessed the solved equation\'s rays (dotted grey) and the fine rays (dashed white).',
'第 26 級搵到，第 22 級解出嘅方程差唔過佢掉咗嘅嘢：跳嗰邊嘅 h₂η² + h₃η³，漂移同跳嘅彎嗰邊嘅 Hε² + Kε³。呢度喺畫任何 Mandelbrot 射線之前就讀呢啲項：沿 c = '+cz(Q.point)+'（複製品嘅分叉，'+lo+' 同 '+hi+' 之間）第一條 Julia 射線，每點經 λ 映過去。一個差係一條射線喺細 |ρ| 倍嗰個圈嘅切點對住佢拍檔喺個圈嘅切點，所以推得郁佢嘅係掉咗嘅項喺兩個圈之間差幾多；除以解出嘅差，就係預計嘅誤差，到 5% 嗰度就係預計嘅圈。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、Mandelbrot 射線（黃色），估完之後仲有解出方程嘅射線（灰色點線）同幼尺嘅射線（白色虛線）。');
putHTML(mlvg,K.ids.map(function(id){var me=K.guess===id,right=id===Q.choices.right,nm=leaveName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mlvs,(pr.toEdge?'From J_c alone, the dropped terms say rung 22\'s solved equation holds within 5% to the whole copy here (predicted worst '+pc(Q.worst.pred)+').':'From J_c alone, the dropped terms say rung 22\'s solved equation leaves 5% at '+M.reachNum(pr).toFixed(2)+' of the copy here.')+' Measured on the fine ruler, where does it leave?',
(pr.toEdge?'淨係用 J_c，掉咗嘅項話第 22 級解出嘅方程喺呢度一直去到成個複製品都喺 5% 以內（預計最多差 '+pc(Q.worst.pred)+'）。':'淨係用 J_c，掉咗嘅項話第 22 級解出嘅方程喺呢度喺複製品 '+M.reachNum(pr).toFixed(2)+' 走出 5%。')+'用幼尺量，佢喺邊度走？');if(!pre){preLater(29,leaves);return;}}else{
var gn=leaveName(K.guess),off=Q.off,rcE=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+M.reachNum(r).toFixed(3);},rcZ=function(r){return r.toEdge?'一直去到成個複製品都企得住':'喺 '+M.reachNum(r).toFixed(3)+' 走出 5%';};
var en='measured on the fine ruler it '+rcE(ms)+'; predicted, it '+rcE(pr)+' (off by '+(off>=0?'+':'−')+Math.abs(off).toFixed(3)+'). Worst miss: predicted '+pc(Q.worst.pred)+', measured '+pc(Q.worst.meas)+'. Read on one circle instead of between the two, the same terms would have said it '+rcE(Q.naive)+'.';
var zhs='幼尺量到佢'+rcZ(ms)+'；預計佢'+rcZ(pr)+'（差 '+(off>=0?'+':'−')+Math.abs(off).toFixed(3)+'）。最多差：預計 '+pc(Q.worst.pred)+'，量到 '+pc(Q.worst.meas)+'。如果淨係喺一個圈讀，唔係兩個圈之間，同一啲項會話佢'+rcZ(Q.naive)+'。';
put(mlvs,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
leavePlot(Q,K.d);
var f1=function(x){return x===null?'—':(x*100).toFixed(1)+'%';},per=Q.circles.map(function(c){return c.s+'× '+f1(c.pred)+' / '+f1(c.meas);}),perZ=Q.circles.map(function(c){return c.s+' 倍 '+f1(c.pred)+' / '+f1(c.meas);});
var C=K.d>=0?Q.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy: the dropped terms are '+dg(C.dOut)+' here and '+dg(C.dIn)+' on the circle |ρ| times smaller, '+dg(C.dd)+' apart, against a solved gap of '+dg(C.solved)+'; the fine ruler measures '+dg(C.fgap)+'.','而家：複製品 '+C.s+' 倍嘅圈：掉咗嘅項喺度係 '+dg(C.dOut)+'，喺細 |ρ| 倍嗰個圈係 '+dg(C.dIn)+'，相差 '+dg(C.dd)+'，解出嘅差係 '+dg(C.solved)+'；幼尺量到 '+dg(C.fgap)+'。'];
put(mlvr,'The miss on each circle, predicted / measured: '+per.join(', ')+'. On the plot (log scale): the amber line is 5%, amber rings the prediction, white dots the fine ruler, a short bar where each crosses 5%. '+on[0],'每個圈嘅誤差，預計 / 量到：'+perZ.join('，')+'。圖上（log 刻度）：黃線係 5%，黃色圈係預計，白色點係幼尺，短棒係各自過 5% 嘅地方。'+on[1]);
leaveTable(K);}
function wholeName(id){return {whole:['Holds within 5% to the whole copy','一直去到成個複製品都喺 5% 以內'],further:['Leaves 5% further out than the series pieces did','走出 5% 嘅地方遠過級數件'],same:['Leaves at about the same place, or nearer','差唔多喺同一個地方走出，或者仲近']}[id];}
function wholePlot(W,d){var w=Math.max(280,Math.round(plotW(mwhpl)||360)),h=Math.round(Math.max(200,Math.min(320,0.6*w))),x0=52,x1=w-16,y0=16,y1=h-44,zh=!!window.__zh;
var C=W.circles,XS=function(v){return x0+(x1-x0)*(Math.log10(v)+2)/2;},vals=[0.95,1.05];
C.forEach(function(c){['qsolved','qhops','qray','qwhole'].forEach(function(k){if(c[k]!==null)vals.push(c[k]);});});
var lo=Math.max(0.7,Math.floor(Math.min.apply(null,vals)*20)/20),hi=Math.min(1.3,Math.ceil(Math.max.apply(null,vals)*20)/20),Y=function(v){return y1-(y1-y0)*(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo);};
var tx=function(x,y,en,zhs,a,extra){return '<text x="'+x.toFixed(1)+'" y="'+y.toFixed(1)+'" text-anchor="'+a+'" fill="#f2f0ea" font-size="12"'+(extra||'')+' data-en="'+en+'" data-zh="'+zhs+'">'+(zh?zhs:en)+'</text>';};
var s='<svg viewBox="0 0 '+w+' '+h+'" width="'+w+'" height="'+h+'" style="display:block;width:100%;height:auto" role="img" aria-label="'+(zh?'每個圈量到 / 預計，逐條射線讀：級數件解出（黃色圈）、淨係 A 成條（灰色點線）、淨係 ζ 成條（灰色虛線）、成條方程（白色），5% 帶（黃色）':'measured / predicted on each circle, read ray by ray: solved with the series pieces (amber rings), A whole only (dotted grey), ζ whole only (dashed grey), the whole equation (white), the 5% band (amber)')+'">';
s+='<defs><clipPath id="whClip"><rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'"/></clipPath></defs>';
s+='<rect x="'+x0+'" y="'+y0+'" width="'+(x1-x0)+'" height="'+(y1-y0)+'" fill="none" stroke="rgba(242,240,234,.3)"/>';
s+='<rect x="'+x0+'" y="'+Y(1.05).toFixed(1)+'" width="'+(x1-x0)+'" height="'+(Y(0.95)-Y(1.05)).toFixed(1)+'" fill="rgba(245,166,35,.14)"/>';
var step=hi-lo>0.3?0.1:0.05;
for(var v=Math.ceil(lo/step-1e-9)*step;v<=hi+1e-9;v+=step)s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(v).toFixed(1)+'" y2="'+Y(v).toFixed(1)+'" stroke="rgba(242,240,234,.12)"/>'+tx(x0-6,Y(v)+4,v.toFixed(2),v.toFixed(2),'end');
s+='<line x1="'+x0+'" x2="'+x1+'" y1="'+Y(1).toFixed(1)+'" y2="'+Y(1).toFixed(1)+'" stroke="#f5a623" stroke-width="2"/>';
[0.01,0.03,0.1,0.3,1].forEach(function(t,k){s+='<line x1="'+XS(t).toFixed(1)+'" x2="'+XS(t).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.12)"/>'+tx(XS(t),y1+16,t+'×',t+'×',k===0?'start':k===4?'end':'middle');});
if(d>=0)s+='<line x1="'+XS(C[d].s).toFixed(1)+'" x2="'+XS(C[d].s).toFixed(1)+'" y1="'+y0+'" y2="'+y1+'" stroke="rgba(242,240,234,.55)" stroke-dasharray="4 4"/>';
s+=tx((x0+x1)/2,y1+34,'the circle, × the copy\'s size (log scale) →','個圈，複製品大細嘅幾多倍（log 刻度）→','middle');
s+=tx(14,(y0+y1)/2,'measured / predicted','量到 / 預計','middle',' transform="rotate(-90 14 '+((y0+y1)/2).toFixed(1)+')"');
s+='<g clip-path="url(#whClip)">';
// [key, stroke, dash, reach, dot fill (null: no dots), width]
[['qhops','#9a97a3','2 4',W.reach.hops,null,1.5],['qray','#9a97a3','7 4',W.reach.ray,null,1.5],['qsolved','#f5a623','',W.reach.solved,'#0b0b10',1.5],['qwhole','#f2f0ea','',W.reach.whole,'#f2f0ea',2]].forEach(function(o){var pts=C.filter(function(c){return c[o[0]]!==null;});
s+='<polyline points="'+pts.map(function(c){return XS(c.s).toFixed(1)+','+Y(c[o[0]]).toFixed(1);}).join(' ')+'" fill="none" stroke="'+o[1]+'" stroke-width="'+o[5]+'"'+(o[2]?' stroke-dasharray="'+o[2]+'"':'')+'/>';
if(o[4])pts.forEach(function(c){s+='<circle cx="'+XS(c.s).toFixed(1)+'" cy="'+Y(c[o[0]]).toFixed(1)+'" r="'+(o[0]==='qwhole'?3:4)+'" fill="'+o[4]+'" stroke="'+(o[0]==='qwhole'?'#0b0b10':o[1])+'" stroke-width="2"/>';});
if(o[3].reach!==null&&!o[3].toEdge)s+='<line x1="'+XS(o[3].reach).toFixed(1)+'" x2="'+XS(o[3].reach).toFixed(1)+'" y1="'+(y1-14)+'" y2="'+y1+'" stroke="'+o[1]+'" stroke-width="3"/>';});
putHTML(mwhpl,s+'</g></svg>');}
var wholeRows=null;
function wholeRowLanded(){var L2=ex.ladder();if(L2.md===27&&L2.wwhole&&L2.wwhole.guess!==null)wholeTable(L2.wwhole);}
function wholeTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!wholeRows){wholeRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!wholeRows[i]&&M.chainReady(27,p[0],p[1]))wholeRows[i]=M.rowKeep('whole',M.wiggleWhole(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},pc=function(x){return (x*100).toFixed(1)+'%';},rc=function(r){return r.toEdge?'≥ 1':r.reach===null?'—':r.reach.toFixed(2);};
putRows(mwhb,all.map(function(p,i){var W=wholeRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!W)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+rc(W.reach.solved)+'</td><td>'+rc(W.reach.hops)+'</td><td>'+rc(W.reach.ray)+'</td><td class="x">'+pc(W.worst.whole)+'</td></tr>';}));
var next=wholeRows.indexOf(null);
if(next<0){var rg=function(xs,dg){return Math.min.apply(null,xs).toFixed(dg)+'–'+Math.max.apply(null,xs).toFixed(dg);},by=function(n){return wholeRows.filter(function(W){return W.f.n===n;});};
var allWhole=wholeRows.every(function(W){return W.reach.whole.toEdge;}),wo=rg(wholeRows.map(function(W){return W.worst.whole*100;}),1),sf=Math.max.apply(null,wholeRows.map(function(W){return W.self;}));
var h4=by(4).filter(function(W){return W.reach.hops.toEdge;}).length,hw4=rg(by(4).map(function(W){return W.worst.hops*100;}),1);
var r23=by(2).concat(by(3)).filter(function(W){return !W.reach.ray.toEdge;}),rr=r23.length?rg(r23.map(function(W){return W.reach.ray.reach;}),2):null;
var st=rg(wholeRows.map(function(W){return W.far?W.far.stretch:1;}),2),tn=rg(wholeRows.map(function(W){return W.far?Math.abs(W.far.turn*180/Math.PI):0;}),0);
put(mwhsm,'All 12 copy × fork: the whole equation '+(allWhole?'holds within 5% out to the whole copy on every one':'does not hold to the whole copy on every one')+' (worst '+wo+'%, the measured rays\' own 2% steps; each root\'s own ray point is c + ε to '+sf.toExponential(0)+'). A whole alone holds to the whole copy on '+h4+' of the 4 1/4 forks (worst '+hw4+'%)'+(rr?'; ζ whole alone leaves 5% at '+rr+' of the copy on '+r23.length+' of the 1/2 and 1/3 forks':'')+'. By the whole copy c + ε\'s own λ is '+st+' of λ at c, turned '+tn+'°.','12 個複製品 × 分叉：成條方程'+(allWhole?'個個都一直去到成個複製品喺 5% 以內':'唔係個個都去到成個複製品')+'（最多差 '+wo+'%，係量到嘅射線自己 2% 一步；每個根自己嘅射線點就係 c + ε，差 '+sf.toExponential(0)+'）。淨係 A 成條，4 個 1/4 分叉入面有 '+h4+' 個去到成個複製品（最多差 '+hw4+'%）'+(rr?'；淨係 ζ 成條，1/2 同 1/3 分叉有 '+r23.length+' 個喺複製品 '+rr+' 走出 5%':'')+'。去到成個複製品，c + ε 自己嘅 λ 係 c 嗰個嘅 '+st+'，轉咗 '+tn+'°。');return;}
put(mwhsm,'','');
all.forEach(function(p,i){if(!wholeRows[i]&&!preNow)M.chainAsk(27,p[0],p[1],wholeRowLanded);});}
function wholes(L,pre){var K=L.wwhole,W=K.W,i;
for(i=0;i<mwhcp.length;i++){var d=mwhcp[i].dataset;mwhcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mwhp.length;i++){var e=mwhp[i].dataset;mwhp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mwhd.length;i++)mwhd[i].setAttribute('aria-pressed',String(+mwhd[i].dataset.i===K.d));
var g=K.guess!==null;mwhw.hidden=!K.pending;mwhs.hidden=K.pending;mwhg.hidden=!W;var sh=!W||!g?(W&&!K.pending||K.pending&&mwhpl._pre?1:0):2;shown(mwhpl,sh);shown(mwhr,sh);shown(mwha,sh);
if(K.pending){put(mwhi,'','');if(!mwhpl._pre)putHTML(mwhpl,'');return;}
if(!W){put(mwhi,'','');put(mwhs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mwhpl,'');return;}
var CC=W.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return (x*100).toFixed(1)+'%';},sv=W.reach.solved;
put(mwhi,'Rung 26 read rung 22\'s equation solved with its pieces as power series. Here neither side is expanded, round the copy\'s fork c = '+cz(W.point)+' (between '+lo+' and '+hi+'): A(ε) = z_L(c + ε) − w(c + ε) from c + ε\'s own hops, and ζ(c + ε) the Julia ray point pulled back from its own target at c + ε, then sent the same hops on; log A = log ζ is solved by Newton for each ray point, starting from rung 22\'s root. On the picture: the circle (amber) and the one |ρ| times smaller (white), the measured rays (amber), and once guessed rung 22\'s equation solved (dotted grey) and the whole equation (dashed white).','第 26 級讀嘅係第 22 級條方程，件件寫成冪級數再解。呢度兩邊都唔展開，圍住複製品嘅分叉 c = '+cz(W.point)+'（'+lo+' 同 '+hi+' 之間）：A(ε) = z_L(c + ε) − w(c + ε) 用 c + ε 自己嘅跳，ζ(c + ε) 係喺 c + ε 由自己目標拉返落嚟嘅 Julia 射線點，再跳同樣咁多下；log A = log ζ 每個射線點用 Newton 解，由第 22 級嘅根開始。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、量到嘅射線（黃色），估完之後仲有第 22 級解出嘅方程（灰色點線）同成條方程（白色虛線）。');
putHTML(mwhg,K.ids.map(function(id){var me=K.guess===id,right=id===W.choices.right,nm=wholeName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mwhs,sv.toEdge?'Solved with the series pieces, rung 22\'s equation already holds within 5% out to the whole copy here (worst '+pc(W.worst.solved)+'). Worked out whole, does it still?':'Solved with the series pieces, rung 22\'s equation leaves 5% at '+sv.reach.toFixed(2)+' of the copy here (worst '+pc(W.worst.solved)+'). Worked out whole, does it hold to the whole copy?',sv.toEdge?'用級數件解，第 22 級條方程喺呢度已經一直去到成個複製品都喺 5% 以內（最多差 '+pc(W.worst.solved)+'）。成條計，仲係咁嗎？':'用級數件解，第 22 級條方程喺呢度複製品 '+sv.reach.toFixed(2)+' 走出 5%（最多差 '+pc(W.worst.solved)+'）。成條計，會唔會一直去到成個複製品？');if(!pre){preLater(27,wholes);return;}}else{
var gn=wholeName(K.guess),wr=W.reach.whole,rc=function(r){return r.toEdge?'holds to the whole copy':'leaves 5% at '+r.reach.toFixed(2);},rz=function(r){return r.toEdge?'去到成個複製品':'喺 '+r.reach.toFixed(2)+' 走出 5%';};
var en=(wr.toEdge?'worked out whole, it holds within 5% out to the whole copy (worst '+pc(W.worst.whole)+'), and lands on the measured rays themselves: each root\'s own ray point at c + ε is c + ε (to '+W.self.toExponential(0)+'), the parameter ray\'s own definition. What is left is the measured rays\' 2% steps.':'worked out whole, it leaves 5% at '+wr.reach.toFixed(2)+' of the copy (worst '+pc(W.worst.whole)+').')+' One side whole at a time: A whole '+rc(W.reach.hops)+' (worst '+pc(W.worst.hops)+'), ζ whole '+rc(W.reach.ray)+' (worst '+pc(W.worst.ray)+').'+(W.far?' At the whole copy c + ε\'s own λ is '+W.far.stretch.toFixed(2)+' × rung 18\'s, turned '+(W.far.turn*180/Math.PI).toFixed(1)+'°.':'');
var zhs=(wr.toEdge?'成條計，一直去到成個複製品都喺 5% 以內（最多差 '+pc(W.worst.whole)+'），仲落正量到嘅射線上面：每個根喺 c + ε 自己嘅射線點就係 c + ε（差 '+W.self.toExponential(0)+'），即係參數射線自己嘅定義。剩返嘅係量到嘅射線 2% 一步。':'成條計，喺複製品 '+wr.reach.toFixed(2)+' 走出 5%（最多差 '+pc(W.worst.whole)+'）。')+'一次淨係計一邊成條：A 成條'+rz(W.reach.hops)+'（最多差 '+pc(W.worst.hops)+'），ζ 成條'+rz(W.reach.ray)+'（最多差 '+pc(W.worst.ray)+'）。'+(W.far?'去到成個複製品，c + ε 自己嘅 λ 係第 18 級嘅 '+W.far.stretch.toFixed(2)+' 倍，轉咗 '+(W.far.turn*180/Math.PI).toFixed(1)+'°。':'');
put(mwhs,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
wholePlot(W,K.d);
var f2=function(x){return x===null?'—':x.toFixed(2);},per=W.circles.map(function(c){return c.s+'× '+f2(c.qsolved)+' / '+f2(c.qwhole);}),perZ=W.circles.map(function(c){return c.s+' 倍 '+f2(c.qsolved)+' / '+f2(c.qwhole);});
var C=K.d>=0?W.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy, measured ray by ray '+dg(C.mgap)+', series pieces solved '+dg(C.solved)+', A whole '+dg(C.hops)+', ζ whole '+dg(C.ray)+', whole '+dg(C.whole)+'.','而家：複製品 '+C.s+' 倍嘅圈，逐條射線量到 '+dg(C.mgap)+'，級數件解出 '+dg(C.solved)+'，A 成條 '+dg(C.hops)+'，ζ 成條 '+dg(C.ray)+'，成條 '+dg(C.whole)+'。'];
put(mwhr,'Measured / predicted on each circle, read ray by ray, series pieces / whole: '+per.join(', ')+'. On the plot (log scale): the amber line is measured = predicted, the amber band 5% either side, amber rings the series pieces solved, white dots the whole equation, dotted grey A whole only, dashed grey ζ whole only, a short bar where each leaves 5%. '+on[0],'每個圈量到 / 預計，逐條射線讀，級數件 / 成條：'+perZ.join('、')+'。圖上（log 刻度）：黃線係量到 = 預計，黃色帶上下 5%，黃色圈係級數件解出，白點係成條方程，灰色點線淨係 A 成條，灰色虛線淨係 ζ 成條，短棒係每個走出 5% 嘅地方。'+on[1]);
wholeTable(K);}
function pasts(L,pre){var K=L.wpast,V=K.V,i;
for(i=0;i<mpecp.length;i++){var d=mpecp[i].dataset;mpecp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mpep.length;i++){var e=mpep[i].dataset;mpep[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mped.length;i++)mped[i].setAttribute('aria-pressed',String(+mped[i].dataset.i===K.d));
var g=K.guess!==null;mpew.hidden=!K.pending;mpes.hidden=K.pending;mpeg.hidden=!V;var sh=!V||!g?(V&&!K.pending||K.pending&&mpepl._pre?1:0):2;shown(mpepl,sh);shown(mper,sh);shown(mpea,sh);
if(K.pending){put(mpei,'','');if(!mpepl._pre)putHTML(mpepl,'');return;}
if(!V){put(mpei,'','');put(mpes,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mpepl,'');return;}
var CC=V.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),pc=function(x){return (x*100).toFixed(1)+'%';},ed=V.edge<V.circles.length;
put(mpei,'Rung 24 read the gap by pairing each cut with the nearest cut, so it had to stop where the gap reaches half the narrowest spacing between cuts: the edge. Here the reader knows which ray is which, round the copy\'s fork c = '+cz(V.point)+' (between '+lo+' and '+hi+'): the ρ-zoom carries the ray at angle θ to the ray at θ′ with 2^l θ′ = 2^(l+d) θ (here ray '+V.pair.map(function(j,k){return (k+1)+' → '+(j+1);}).join(', ')+'), and each ray\'s offset is followed outwards circle by circle. On the picture: the circle (amber) and the one |ρ| times smaller (white), the measured rays (amber), and once guessed the third order (dotted grey) and rung 22\'s equation solved (dashed white).','第 24 級讀個差係將每個切點配最近嗰個切點，所以個差去到切點之間最窄距離一半嘅地方就要停：條邊。呢度讀法知道邊條射線係邊條，圍住複製品嘅分叉 c = '+cz(V.point)+'（'+lo+' 同 '+hi+' 之間）：ρ 放大將角度 θ 嘅射線帶去 θ′ 嗰條，2^l θ′ = 2^(l+d) θ（呢度射線 '+V.pair.map(function(j,k){return (k+1)+' → '+(j+1);}).join('、')+'），每條射線嘅偏移由裏面一個圈一個圈跟出去。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、量到嘅射線（黃色），估完之後仲有三階（灰色點線）同第 22 級解出嘅方程（白色虛線）。');
putHTML(mpeg,K.ids.map(function(id){var me=K.guess===id,right=id===V.choices.right,nm=pastName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mpes,ed?'Solved, rung 22\'s equation holds within '+pc(V.worstBefore)+' up to the edge at '+V.lastSize+' of the copy. Past it, does it still hold within 5%?':'Here there is no edge: the nearest cut is the ray\'s own out to the whole copy, and the solved equation holds within '+pc(V.worstBefore)+'. Read ray by ray, does it still hold within 5% out to the whole copy?',ed?'解出嚟，第 22 級條方程去到複製品 '+V.lastSize+' 條邊都喺 '+pc(V.worstBefore)+' 以內。過咗邊，仲喺 5% 以內嗎？':'呢度冇邊：最近嘅切點一直到成個複製品都係自己條射線嘅，解出嘅方程喺 '+pc(V.worstBefore)+' 以內。逐條射線讀，仲係一直去到成個複製品都喺 5% 以內嗎？');if(!pre){preLater(26,pasts);return;}}else{
var gn=pastName(K.guess),sv=V.solved,lv=V.leave,dgs=function(a){return (a*180/Math.PI).toFixed(1)+'°';};
var en=(sv.toEdge?'read ray by ray, the solved equation holds within 5% out to the whole copy (worst '+pc(V.worst)+').':'read ray by ray, the solved equation leaves 5% at '+sv.reach.toFixed(2)+' of the copy (worst '+pc(V.worst)+'); there its miss is '+dgs(lv.cut)+', the terms it drops '+dgs(lv.drop)+': it is the equation\'s own truncation.')+' The third order, read past the edge too, '+(V.reach.third.toEdge?'holds to the whole copy.':'leaves 5% at '+V.reach.third.reach.toFixed(2)+'.');
var zhs=(sv.toEdge?'逐條射線讀，解出嘅方程一直去到成個複製品都喺 5% 以內（最多差 '+pc(V.worst)+'）。':'逐條射線讀，解出嘅方程喺複製品 '+sv.reach.toFixed(2)+' 走出 5%（最多差 '+pc(V.worst)+'）；嗰度誤差 '+dgs(lv.cut)+'，佢掉咗嗰幾項 '+dgs(lv.drop)+'：係條方程自己嘅截斷。')+'三階過咗邊都讀埋，'+(V.reach.third.toEdge?'去到成個複製品都啱。':'喺 '+V.reach.third.reach.toFixed(2)+' 走出 5%。');
put(mpes,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
pastPlot(V,K.d);
var f2=function(x){return x===null?'—':x.toFixed(2);},per=V.circles.map(function(c){return c.s+'× '+f2(c.qthird)+' / '+f2(c.qsolved)+(c.past?' (past the edge)':'');}),perZ=V.circles.map(function(c){return c.s+' 倍 '+f2(c.qthird)+' / '+f2(c.qsolved)+(c.past?'（過咗邊）':'');});
var C=K.d>=0?V.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy, measured ray by ray '+dg(C.mgap)+' (nearest cut '+dg(C.cutGap)+'), third order '+dg(C.third)+', solved '+dg(C.solved)+(C.past?'; past rung 24\'s edge, now read.':'.'),'而家：複製品 '+C.s+' 倍嘅圈，逐條射線量到 '+dg(C.mgap)+'（最近切點 '+dg(C.cutGap)+'），三階 '+dg(C.third)+'，解出 '+dg(C.solved)+(C.past?'；過咗第 24 級嘅邊，而家讀到。':'。')];
put(mper,'Measured / predicted on each circle, read ray by ray, third order / solved: '+per.join(', ')+'. On the plot (log scale): the amber line is measured = predicted, the amber band 5% either side, dashed white the third order, amber rings the equation solved, a short bar where each leaves 5%, hatched past rung 24\'s edge (now read). '+on[0],'每個圈量到 / 預計，逐條射線讀，三階 / 解出：'+perZ.join('、')+'。圖上（log 刻度）：黃線係量到 = 預計，黃色帶上下 5%，白色虛線三階，黃色圈係解出嘅方程，短棒係每個走出 5% 嘅地方，斜紋係過咗第 24 級嘅邊（而家讀到）。'+on[1]);
pastTable(K);}
function thirds(L,pre){var K=L.wthird,T=K.T,i;
for(i=0;i<mthcp.length;i++){var d=mthcp[i].dataset;mthcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mthp.length;i++){var e=mthp[i].dataset;mthp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mthd.length;i++)mthd[i].setAttribute('aria-pressed',String(+mthd[i].dataset.i===K.d));
var g=K.guess!==null;mthw.hidden=!K.pending;mths.hidden=K.pending;mthg.hidden=!T;var sh=!T||!g?(T&&!K.pending||K.pending&&mthpl._pre?1:0):2;shown(mthpl,sh);shown(mthr,sh);shown(mtha,sh);
if(K.pending){put(mthi,'','');if(!mthpl._pre)putHTML(mthpl,'');return;}
if(!T){put(mthi,'','');put(mths,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mthpl,'');return;}
var CC=T.S.X.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),sr=T.second,s2=sr.toEdge?'holds to the edge ('+T.lastSize+' of the copy)':'leaves 5% at '+sr.reach.toFixed(2)+' of the copy',z2=sr.toEdge?'一直去到邊（複製品 '+T.lastSize+'）都啱':'喺複製品 '+sr.reach.toFixed(2)+' 走出 5%';
put(mthi,'Rung 24 carried rung 23\'s second order out to the whole copy round the copy\'s fork c = '+cz(T.point)+' (between '+lo+' and '+hi+'). Here the series goes one order further: the ε³ terms (α₄ and β₄, the hops\' fourth derivatives; F = d³/dc³ log ζ, D\'s second drift; and the cross terms that come with them), on the same thirteen circles with the same edge. One more line rides along: rung 22\'s own first-order equation, ε = λη · e^{b₂η + (D − a₂)ε}, solved on each ray point instead of expanded. On the picture: the circle (amber) and the one |ρ| times smaller (white), the measured rays (amber), and once guessed the second order (dotted grey) and the third order (dashed white).','第 24 級將第 23 級嘅二階帶到成個複製品，圍住複製品嘅分叉 c = '+cz(T.point)+'（'+lo+' 同 '+hi+' 之間）。呢度級數再多一階：ε³ 嗰幾項（α₄ 同 β₄，跳步嘅四階導數；F = d³/dc³ log ζ，D 嘅二次偏差；同埋跟住嚟嘅交叉項），用同樣十三個圈、同一條邊。仲多一條線：第 22 級自己嘅一階方程 ε = λη · e^{b₂η + (D − a₂)ε}，每個射線點直接解，唔展開。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、量到嘅射線（黃色），估完之後仲有二階（灰色點線）同三階（白色虛線）。');
putHTML(mthg,K.ids.map(function(id){var me=K.guess===id,right=id===T.choices.right,nm=thirdName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mths,'Here the second order '+s2+'. Add the ε³ terms: where does the third order leave 5%, against the second?','呢度二階'+z2+'。加埋 ε³ 嗰幾項：三階喺邊度走出 5%，同二階比？');if(!pre){preLater(25,thirds);return;}}else{
var gn=thirdName(K.guess),tr=T.third,wl=T.wall.third,sv=T.solved;
var en=(tr.toEdge?'the third order holds to the edge ('+T.lastSize+' of the copy), as the second order '+(sr.toEdge?'did':'did not')+'.':'the third order leaves 5% at '+tr.reach.toFixed(2)+' of the copy ('+(tr.reach/(sr.reach||1)).toFixed(2)+'× the second order\'s '+reachAt(sr)+'), where |(D − a₂)λη| = '+wl.toFixed(2)+': the series\' wall is 1/e ≈ 0.37.')+' Solved instead of expanded, rung 22\'s equation '+(sv.toEdge?'holds to the edge':'leaves at '+reachAt(sv))+(T.edgeSize===null?' (the whole copy)':'')+', missing by at most '+(T.worst*100).toFixed(1)+'%.';
var zhs=(tr.toEdge?'三階一直去到邊（複製品 '+T.lastSize+'）都啱，二階'+(sr.toEdge?'都係':'就唔係')+'。':'三階喺複製品 '+tr.reach.toFixed(2)+' 走出 5%（二階 '+reachAt(sr)+' 嘅 '+(tr.reach/(sr.reach||1)).toFixed(2)+' 倍），嗰度 |(D − a₂)λη| = '+wl.toFixed(2)+'：級數嘅牆係 1/e ≈ 0.37。')+'唔展開、直接解，第 22 級條方程'+(sv.toEdge?'一直去到邊':'喺 '+reachAt(sv)+' 走出')+(T.edgeSize===null?'（成個複製品）':'')+'，最多差 '+(T.worst*100).toFixed(1)+'%。';
put(mths,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
thirdPlot(T,K.d);
var f2=function(x){return x===null?'—':x.toFixed(2);},per=T.circles.map(function(c){return c.s+'× '+(c.past?'(past the edge)':f2(c.r2)+' / '+f2(c.r3)+' / '+f2(c.rs));}),perZ=T.circles.map(function(c){return c.s+' 倍 '+(c.past?'（過咗邊）':f2(c.r2)+' / '+f2(c.r3)+' / '+f2(c.rs));});
var C=K.d>=0?T.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy, measured '+dg(C.mgap)+', second order '+dg(C.second)+', third order '+dg(C.third)+', solved '+dg(C.solved)+(C.past?'; past the edge, not counted.':'.'),'而家：複製品 '+C.s+' 倍嘅圈，量到 '+dg(C.mgap)+'，二階 '+dg(C.second)+'，三階 '+dg(C.third)+'，解出 '+dg(C.solved)+(C.past?'；過咗邊，唔計。':'。')];
put(mthr,'Measured / predicted on each circle, second order / third order / solved: '+per.join(', ')+'. On the plot (log scale): the amber line is measured = predicted, the amber band 5% either side, dotted grey the second order, dashed white the third order, amber rings the equation solved, a short bar where each leaves 5%, grey past the edge. |D| · ε at the third order\'s reach: '+T.dReach.toFixed(2)+'. '+on[0],'每個圈量到 / 預計，二階 / 三階 / 解出：'+perZ.join('、')+'。圖上（log 刻度）：黃線係量到 = 預計，黃色帶上下 5%，灰色點線二階，白色虛線三階，黃色圈係解出嘅方程，短棒係每個走出 5% 嘅地方，灰色係過咗邊。三階去到嘅地方 |D| · ε：'+T.dReach.toFixed(2)+'。'+on[1]);
thirdTable(K);}
var reachRows=null;
function reachRowLanded(){var L2=ex.ladder();if(L2.md===24&&L2.wreach&&L2.wreach.guess!==null)reachTable(L2.wreach);}
function reachTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!reachRows){reachRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!reachRows[i]&&M.chainReady(24,p[0],p[1]))reachRows[i]=M.rowKeep('reach',M.wiggleReach(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;};
putRows(mrcb,all.map(function(p,i){var X=reachRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!X)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+reachAt(X.first,3)+'</td><td class="x">'+reachAt(X.second)+'</td><td>'+(X.edgeSize===null?'—':X.edgeSize)+'</td></tr>';}));
var next=reachRows.indexOf(null);
if(next<0){var rg=function(xs,dg){return Math.min.apply(null,xs).toFixed(dg)+'–'+Math.max.apply(null,xs).toFixed(dg);},by=function(n){return reachRows.filter(function(X){return X.f.n===n;});};
var s3=rg(by(3).map(function(X){return X.second.reach;}),2),s2=rg(by(2).map(function(X){return X.second.reach;}),2),f34=rg(by(3).concat(by(4)).map(function(X){return X.first.reach;}),3),f2=rg(by(2).map(function(X){return X.first.reach;}),2),dr=rg(reachRows.map(function(X){return X.dReach;}),2),e4=by(4).every(function(X){return X.second.toEdge;});
put(mrcsm,'All 12 copy × fork: the second order leaves 5% at '+s3+' of the copy on the 1/3 forks and '+s2+' on the 1/2 forks'+(e4?', and holds to the edge on the 1/4 forks':'')+'; the first order leaves at '+f34+' on the 1/3 and 1/4 forks, '+f2+' on the 1/2 forks. |D| · ε at the reach: '+dr+'.','12 個複製品 × 分叉：二階喺 1/3 分叉複製品 '+s3+'、1/2 分叉 '+s2+' 走出 5%'+(e4?'，1/4 分叉一直去到邊':'')+'；一階喺 1/3 同 1/4 分叉 '+f34+'、1/2 分叉 '+f2+' 走出。去到嘅地方 |D| · ε：'+dr+'。');return;}
put(mrcsm,'','');
all.forEach(function(p,i){if(!reachRows[i]&&!preNow)M.chainAsk(24,p[0],p[1],reachRowLanded);});}
function reaches(L,pre){var K=L.wreach,X=K.X,i;
for(i=0;i<mrccp.length;i++){var d=mrccp[i].dataset;mrccp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mrcp.length;i++){var e=mrcp[i].dataset;mrcp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mrcd.length;i++)mrcd[i].setAttribute('aria-pressed',String(+mrcd[i].dataset.i===K.d));
var g=K.guess!==null;mrcw.hidden=!K.pending;mrcs.hidden=K.pending;mrcg.hidden=!X;var sh=!X||!g?(X&&!K.pending||K.pending&&mrcpl._pre?1:0):2;shown(mrcpl,sh);shown(mrcr,sh);shown(mrca,sh);
if(K.pending){put(mrci,'','');if(!mrcpl._pre)putHTML(mrcpl,'');return;}
if(!X){put(mrci,'','');put(mrcs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mrcpl,'');return;}
var XX=X.S.X,CC=XX.C,lo=CC.lo.join('/'),hi=CC.hi.join('/'),C10=X.circles[M.REACH_START],q10=C10.r2.toFixed(2);
put(mrci,'Rung 23\'s second order held within 5% on all of rung 20\'s circles round the copy\'s fork c = '+cz(X.point)+' (between '+lo+' and '+hi+'), the biggest a tenth of the copy. Here the circles go on out to the whole copy: thirteen of them, from a hundredth of the copy to all of it, each measured as rung 20 measures (the cuts on r and on r / |ρ|, turned by arg ρ) and set against the first order (rung 22) and the second order (rung 23). The measurement has its own edge: a gap is read by pairing each cut with the nearest one, so once the gap reaches half the narrowest spacing between cuts it can no longer tell a ray from its neighbour; circles past that edge are drawn, not counted. An order leaves 5% where it misses on two circles in a row (one stray miss is rounding in the rays). On the picture: the circle (amber) and the one |ρ| times smaller (white), the measured rays (amber), and once guessed the first order (dotted grey) and the second order (dashed white).','第 23 級嘅二階喺第 20 級所有圈都喺 5% 以內，圍住複製品嘅分叉 c = '+cz(X.point)+'（'+lo+' 同 '+hi+' 之間），最大嗰個係複製品十分一。呢度啲圈繼續向外，去到成個複製品：十三個，由複製品百分一到成個，每個都用第 20 級嘅方法量（r 同 r / |ρ| 上面嘅切點，轉 arg ρ），再同一階（第 22 級）同二階（第 23 級）比。量法有自己嘅邊：個差係將每個切點配最近嗰個嚟讀，所以差去到切點之間最窄距離嘅一半，就分唔到一條射線同佢隔籬嗰條；過咗呢條邊嘅圈照畫，但唔計。一個階連續兩個圈差過 5% 先算走出 5%（單獨一個係射線嘅捨入）。圖上：個圈（黃色）同細 |ρ| 倍嗰個（白色）、量到嘅射線（黃色），估完之後仲有一階（灰色點線）同二階（白色虛線）。');
putHTML(mrcg,K.ids.map(function(id){var me=K.guess===id,right=id===X.choices.right,nm=reachName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mrcs,'On a tenth of the copy the second order holds: measured '+degs(C10.mgap)+', second order '+degs(C10.second)+' (measured / predicted '+q10+'). Going on out, how much further does it hold within 5%?','喺複製品十分一，二階啱：量到 '+degs(C10.mgap)+'，二階 '+degs(C10.second)+'（量到 / 預計 '+q10+'）。再向外，佢仲可以喺 5% 以內去到幾遠？');if(!pre){preLater(24,reaches);return;}}else{
var gn=reachName(K.guess),sr=X.second,fr=reachAt(X.first,3);
var en=sr.toEdge?'the second order never leaves 5% before the edge: it holds on every circle out to '+X.lastSize+' of the copy; from '+X.edgeSize+' on the gap is half the cuts\' spacing and cannot be read. The first order leaves at '+fr+'.':'the second order leaves 5% at '+sr.reach.toFixed(2)+' of the copy, '+(sr.reach/0.1).toFixed(1)+'× further than a tenth; the first order at '+fr+'.';
var zhs=sr.toEdge?'二階去到邊都未走出 5%：一直去到複製品 '+X.lastSize+' 每個圈都啱；由 '+X.edgeSize+' 開始，個差係切點距離嘅一半，讀唔到。一階喺 '+fr+' 走出。':'二階喺複製品 '+sr.reach.toFixed(2)+' 走出 5%，比十分一遠 '+(sr.reach/0.1).toFixed(1)+' 倍；一階喺 '+fr+'。';
put(mrcs,(K.right?'Right: ':'Not "'+gn[0].toLowerCase()+'": ')+en,(K.right?'啱：':'唔係「'+gn[1]+'」：')+zhs);}
reachPlot(X,K.d);
var per=X.circles.map(function(c){return c.s+'× '+(c.past?'(past the edge)':(c.r1===null?'—':c.r1.toFixed(2))+' / '+(c.r2===null?'—':c.r2.toFixed(2)));}),perZ=X.circles.map(function(c){return c.s+' 倍 '+(c.past?'（過咗邊）':(c.r1===null?'—':c.r1.toFixed(2))+' / '+(c.r2===null?'—':c.r2.toFixed(2)));});
var C=K.d>=0?X.circles[K.d]:null,dg=function(a){return a===null?'—':degs(a);};
var on=!C?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+C.s+'× the copy, measured '+dg(C.mgap)+', first order '+dg(C.first)+', second order '+dg(C.second)+(C.past?'; past the edge, not counted.':'.'),'而家：複製品 '+C.s+' 倍嘅圈，量到 '+dg(C.mgap)+'，一階 '+dg(C.first)+'，二階 '+dg(C.second)+(C.past?'；過咗邊，唔計。':'。')];
put(mrcr,'Measured / predicted on each circle, first order / second order: '+per.join(', ')+'. On the plot (log scale): the amber line is measured = predicted, the amber band 5% either side, dotted grey the first order, dashed white the second order, a short bar where each leaves 5%, grey past the edge. |D| · ε at the second order\'s reach: '+X.dReach.toFixed(2)+'. '+on[0],'每個圈量到 / 預計，一階 / 二階：'+perZ.join('、')+'。圖上（log 刻度）：黃線係量到 = 預計，黃色帶上下 5%，灰色點線一階，白色虛線二階，短棒係每個階走出 5% 嘅地方，灰色係過咗邊。二階去到嘅地方 |D| · ε：'+X.dReach.toFixed(2)+'。'+on[1]);
reachTable(K);}
var logRows=null;
function logRowLanded(){var L2=ex.ladder();if(L2.md===21&&L2.wlog&&L2.wlog.guess!==null)logTable(L2.wlog);}
function logTable(K){var all=[];M.COPY_LIST.forEach(function(c){M.FORK_LIST.forEach(function(f){all.push([c,f]);});});
if(!logRows){logRows=all.map(function(){return null;});}
all.forEach(function(p,i){if(!logRows[i]&&M.chainReady(21,p[0],p[1]))logRows[i]=M.rowKeep('log',M.wiggleLog(p[0],p[1]),p[0],p[1]);});
var nm=function(c,f){var C=M.pairName(c);return C.lo.join('/')+' · 1/'+f.n;},zh=!!window.__zh;
var html=all.map(function(p,i){var G=logRows[i],now=p[0].k===K.c.k&&p[0].n===K.c.n&&p[1].n===K.f.n;
if(!G)return '<tr><td>'+nm(p[0],p[1])+'</td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td><td class="sk"><i></i></td></tr>';
return '<tr'+(now?' class="now"':'')+'><td>'+nm(p[0],p[1])+'</td><td>'+G.drift.toFixed(0)+'</td><td>'+G.predicted.toFixed(2)+'</td><td class="x">'+G.climb.toFixed(2)+'</td><td>'+G.ratio.toFixed(2)+'</td></tr>';}).join('');
putHTML(mlgb,html);
var next=logRows.indexOf(null);
if(next<0){var rs=logRows.map(function(G){return G.ratio;}),lo=Math.min.apply(null,rs).toFixed(2),hi=Math.max.apply(null,rs).toFixed(2);
put(mlgsm,'All 12 copy × fork: measured / predicted '+lo+'..'+hi+'. The drift, counted once a trip round the loop, predicts the climb within 15%.','12 個複製品 × 分叉：量到 / 預計 '+lo+'..'+hi+'。偏差每兜一個圈數一次，預計到升幅，誤差 15% 以內。');return;}
put(mlgsm,'Working out the other copies and forks…','計緊其他複製品同分叉…');
all.forEach(function(p,i){if(!logRows[i])M.chainAsk(21,p[0],p[1],logRowLanded);});}
function logs(L){var K=L.wlog,G=K.G,i;
for(i=0;i<mlgcp.length;i++){var d=mlgcp[i].dataset;mlgcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mlgp.length;i++){var e=mlgp[i].dataset;mlgp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mlgd.length;i++)mlgd[i].setAttribute('aria-pressed',String(+mlgd[i].dataset.d===K.d));
var g=K.guess!==null;mlgw.hidden=!K.pending;mlgs.hidden=K.pending;mlgg.hidden=!G;mlgpl.hidden=!G||!g;mlgr.hidden=!G||!g;mlga.hidden=!G||!g;
if(K.pending){put(mlgi,'','');putHTML(mlgpl,'');return;}
if(!G){put(mlgi,'','');put(mlgs,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mlgpl,'');return;}
var X=G.X,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),dr=G.drho,dz=cplx(dr[0],dr[1],2),sz=G.size.toFixed(3),loops=G.loops.toFixed(1),pr=G.R.mperR.map(function(x){return x.toFixed(2);});
put(mlgi,'Rung 20 found the Mandelbrot set\'s gap / r climbing a steady step each decade round the copy\'s fork c = '+cz(X.point)+' (between '+lo+' and '+hi+'): '+pr.join(', ')+'. Why? A point c′ near c has its own loop, whose multiplier ρ(c′) drifts off ρ as c′ moves: dρ/dc = '+dz+', |ρ′/ρ| = '+G.drift.toFixed(1)+'. Each trip round the loop turns c′\'s spiral by a little extra, Im(ρ′/ρ · (c′ − c)), and one trip stretches by |ρ| = '+sz+', so getting 10 times smaller takes log 10 / log|ρ| = '+loops+' trips. On the picture: rung 20\'s circles, amber ticks where the rays cut r, white where they cut r / |ρ|, turned by arg ρ.','第 20 級發現 Mandelbrot 集合嘅差 / r 喺複製品嘅分叉 c = '+cz(X.point)+'（'+lo+' 同 '+hi+' 之間）每個十倍都升差唔多一樣咁多：'+pr.join('、')+'。點解？c 附近一點 c′ 有自己嘅循環，佢嘅乘數 ρ(c′) 隨住 c′ 郁而偏離 ρ：dρ/dc = '+dz+'，|ρ′/ρ| = '+G.drift.toFixed(1)+'。每兜一個圈，c′ 嘅螺旋就多轉少少，Im(ρ′/ρ · (c′ − c))；兜一個圈拉長 |ρ| = '+sz+' 倍，所以細 10 倍要兜 log 10 / log|ρ| = '+loops+' 個圈。圖上：第 20 級嘅圈，黃色刻度係射線切 r 嘅位，白色係切 r / |ρ| 嘅位（轉咗 arg ρ）。');
var ok=K.drifts.every(function(q){return q;}),dl=ok?K.drifts.map(function(q){return q.drift.toFixed(0)+' (1/'+q.f.n+')';}):[],sl=ok?K.drifts.map(function(q){return q.size.toFixed(2);}):[];
putHTML(mlgg,K.ids.map(function(id){var me=K.guess===id,right=K.choices&&id===K.choices.right,nm=logName(id),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+id+'" aria-pressed="'+(g&&!!right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mlgs,'At this copy\'s forks the loop\'s multiplier drifts |ρ′/ρ| = '+dl.join(', ')+', and one trip stretches |ρ| = '+sl.join(', ')+' (a smaller stretch: more trips per decade). Whose gap / r climbs fastest per decade?','喺呢個複製品嘅分叉，循環嘅乘數偏離 |ρ′/ρ| = '+dl.join('、')+'，兜一個圈拉長 |ρ| = '+sl.join('、')+' 倍（拉得少：每個十倍兜多啲圈）。邊個嘅差 / r 每個十倍升得最快？');putHTML(mlgpl,'');putHTML(mlgb,'');return;}
var Ch=K.choices,rn=logName(Ch.right),gn=logName(K.guess),per=Ch.forks.map(function(F){return '1/'+F.f.n+': '+F.predicted.toFixed(2)+' / '+F.climb.toFixed(2);});
put(mlgs,(K.right?'Right: ':'Not '+(K.guess==='same'?'all the same':'the '+gn[0])+': ')+'the '+rn[0]+', drifting fastest and stretching least. Predicted / measured climb per decade: '+per.join(', ')+'.',(K.right?'啱：':'唔係'+gn[1]+'：')+rn[1]+'，偏得最快、拉得最少。每個十倍預計 / 量到嘅升幅：'+per.join('、')+'。');
logPlot(G,K.d);
var on=K.d<0?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+['r','r/10','r/100','r/10³','r/10⁴'][K.d]+', gap / r measured '+pr[K.d]+', predicted '+G.line[K.d].toFixed(2)+'.','而家：圈 '+['r','r/10','r/100','r/10³','r/10⁴'][K.d]+'，差 / r 量到 '+pr[K.d]+'，預計 '+G.line[K.d].toFixed(2)+'。'];
put(mlgr,'Amber dots, rung 20\'s measured gap / r on each circle (as a multiple of the first): '+pr.join(', ')+', climbing '+G.climb.toFixed(3)+' per decade. Dashed white, the prediction from dρ/dc alone: '+G.predicted.toFixed(3)+' per decade. Measured / predicted = '+G.ratio.toFixed(2)+'. '+on[0],'黃點係第 20 級喺每個圈量到嘅差 / r（第一個圈嘅倍數）：'+pr.join('、')+'，每個十倍升 '+G.climb.toFixed(3)+'。白色虛線係淨係用 dρ/dc 預計嘅：每個十倍 '+G.predicted.toFixed(3)+'。量到 / 預計 = '+G.ratio.toFixed(2)+'。'+on[1]);
logTable(K);}
function rates(L){var K=L.rate,R=K.R,i;
for(i=0;i<mwdcp.length;i++){var d=mwdcp[i].dataset;mwdcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mwdp.length;i++){var e=mwdp[i].dataset;mwdp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mwdd.length;i++)mwdd[i].setAttribute('aria-pressed',String(+mwdd[i].dataset.d===K.d));
var g=K.guess!==null;mwdw.hidden=!K.pending;mwds.hidden=K.pending;mwdg.hidden=!R;mwdpl.hidden=!R||!g;mwdr.hidden=!R||!g;
if(K.pending){put(mwdi,'','');putHTML(mwdpl,'');return;}
if(!R){put(mwdi,'','');put(mwds,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');putHTML(mwdpl,'');return;}
var X=R.X,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),sz=R.size.toFixed(3),D=R.decades;
put(mwdi,'Rung 19 zoomed in on the copy\'s fork c = '+cz(X.point)+' (between '+lo+' and '+hi+') by its loop\'s ρ, |ρ| = '+sz+', and measured the worst gap between the cuts before and after: the Julia set\'s shrank with the circle, the Mandelbrot set\'s more slowly. How much more slowly? Five circles round c, each 10 times smaller than the one before, from 0.1 × the copy\'s size down to 10⁻⁵ of it. On each: dashed amber, the circle r; dashed white, the circle |ρ| times smaller; amber lines, the Mandelbrot set\'s rays.','第 19 級喺複製品嘅分叉 c = '+cz(X.point)+'（'+lo+' 同 '+hi+' 之間）放大佢循環嘅 ρ 倍，|ρ| = '+sz+'，量放大前後切點最大嘅差：Julia 集合嘅差同個圈一齊縮，Mandelbrot 集合嘅縮得慢啲。慢幾多？c 附近五個圈，一個細過一個 10 倍，由複製品大細嘅 0.1 倍去到佢嘅 10⁻⁵。每個圈：黃色虛線係圈 r；白色虛線係細 |ρ| 倍嘅圈；黃色線係 Mandelbrot 集合嘅射線。');
putHTML(mwdg,R.choices.map(function(q){var me=K.guess===q.id,right=q.id==='less',nm=dieName(q),cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-id="'+q.id+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+' data-en="'+nm[0]+'" data-zh="'+nm[1]+'">'+(window.__zh?nm[1]:nm[0])+'</button>';}).join(''));
if(!g){put(mwds,'The circle shrinks 10×: how much does the Mandelbrot set\'s gap shrink?','個圈細咗 10 倍：Mandelbrot 集合嘅差細咗幾多倍？');putHTML(mwdpl,'');return;}
var gn=dieName(R.choices.filter(function(q){return q.id===K.guess;})[0]),ms=R.mslope.toFixed(2),js=R.jslope.toFixed(2);
put(mwds,(K.right?'Right: ':'Not '+gn[0]+': ')+'about '+R.about+'× per decade (slope '+ms+'); the Julia set\'s shrinks 10× (slope '+js+'), as fast as the circle. Ticks on circle r: amber, where the rays cut r; white, where they cut the circle |ρ| times smaller, turned by arg ρ. The gap between them is the wiggle at that size.',(K.right?'啱：':'唔係 '+gn[1]+'：')+'每個十倍大約細 '+R.about+' 倍（斜率 '+ms+'）；Julia 集合嘅細 10 倍（斜率 '+js+'），同個圈一樣快。圈 r 上面嘅刻度：黃色係射線切 r 嘅位；白色係佢哋切細 |ρ| 倍嗰個圈嘅位，轉咗 arg ρ。兩個之間嘅差就係嗰個大細嘅擺動。');
diePlot(R,K.d);
var list=function(k){return D.map(function(q){return sig(q[k]);});},rt=R.mratios.map(function(x){return x.toFixed(1)+'×';}),pr=R.mperR.map(function(x){return x.toFixed(2);}),pj=R.jperR.map(function(x){return x.toFixed(2);}),xl=['r','r/10','r/100','r/10³','r/10⁴'];
var on=K.d<0?['This is not one of the circles: tap a circle to come back.','呢個唔係其中一個圈：撳一個圈返嚟。']:['On show: circle '+xl[K.d]+', Julia gap '+sig(D[K.d].jgap)+', Mandelbrot gap '+sig(D[K.d].mgap)+'.','而家：圈 '+xl[K.d]+'，Julia 差 '+sig(D[K.d].jgap)+'，Mandelbrot 差 '+sig(D[K.d].mgap)+'。'];
put(mwdr,'Each gap against its circle, both on a log scale (one step right: the circle 10 times smaller). White, the Julia set: '+list('jgap').join(', ')+', a line of slope '+js+': 10× per decade. Amber, the Mandelbrot set: '+list('mgap').join(', ')+', slope '+ms+': about '+R.about+'× per decade. Not a clean number: decade by decade it shrinks '+rt.join(', ')+': never one steady number, more at the small circles than at the big ones, and its gap / r climbs '+pr.join(', ')+' (the Julia set\'s stays near 1: '+pj.join(', ')+'). The wiggle does die, but slower than the circle by a log: gap ≈ r × (a + b · log(1/r)). '+on[0],'每個差對住佢個圈，兩樣都用 log 尺度（向右一格：個圈細 10 倍）。白色，Julia 集合：'+list('jgap').join('、')+'，一條斜率 '+js+' 嘅線：每個十倍細 10 倍。黃色，Mandelbrot 集合：'+list('mgap').join('、')+'，斜率 '+ms+'：每個十倍大約細 '+R.about+' 倍。唔係整齊嘅數：逐個十倍睇，佢細 '+rt.join('、')+'：從來唔係一個固定嘅數，細圈細得多過大圈；佢嘅差 / r 由 '+pr.join('、')+' 咁升（Julia 集合嘅一直喺 1 附近：'+pj.join('、')+'）。擺動係會消失，但係比個圈慢一個 log：差 ≈ r ×（a + b · log(1/r)）。'+on[1]);}
function turns(L){var K=L.turn,S=K.S,i;
for(i=0;i<mtncp.length;i++){var d=mtncp[i].dataset;mtncp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mtnp.length;i++){var e=mtnp[i].dataset;mtnp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mtnsd.length;i++)mtnsd[i].setAttribute('aria-pressed',String(mtnsd[i].dataset.side===K.side));
for(i=0;i<mtndp.length;i++)mtndp[i].setAttribute('aria-pressed',String(K.side!=='other'&&+mtndp[i].dataset.d===K.depth));
$('mTurnWait').hidden=!K.pending;mtns.hidden=!!K.pending;if(K.pending){mtng.hidden=mtnr.hidden=true;put(mtni,'','');return;}
var g=K.guess!==null;mtng.hidden=!S;mtnr.hidden=!S||!g;
if(!S){put(mtni,'','');put(mtns,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');return;}
var X=S.X,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),q=X.count,st=S.stretch.toFixed(3);
put(mtni,'Rung 17 found '+q+' arms round the copy\'s fork c = '+cz(X.point)+' (between '+lo+' and '+hi+') in the Mandelbrot set, and '+q+' round z = c in its Julia set, but the two pictures sat at a slant. Tan Lei: near c, the Mandelbrot set is the Julia set times one complex number λ, M − c ≈ λ · (J − c). Here λ = '+cz(S.lam)+': it stretches by |λ| = '+st+'. The Julia picture is painted stretched by |λ|, in the Mandelbrot set\'s own frame. Amber ticks: where the Mandelbrot set\'s rays cut the circle; white ticks: where the Julia set\'s rays do.','第 17 級喺 Mandelbrot 集合，複製品嘅分叉 c = '+cz(X.point)+'（'+lo+' 同 '+hi+' 之間）數到 '+q+' 支，喺佢嘅 Julia 集合 z = c 都係 '+q+' 支，但兩幅圖擺得斜斜哋。譚蕾：喺 c 附近，Mandelbrot 集合就係 Julia 集合乘一個複數 λ，M − c ≈ λ · (J − c)。呢度 λ = '+cz(S.lam)+'：拉長 |λ| = '+st+' 倍。Julia 嗰幅圖已經拉長咗 |λ| 倍，畫喺 Mandelbrot 集合自己嘅框入面。黃色刻度：Mandelbrot 集合嘅射線切個圈嘅位；白色刻度：Julia 集合嘅射線切個圈嘅位。');
mtng.innerHTML=S.choices.map(function(n){var me=K.guess===n,right=n===S.deg,cls='guess'+(g&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+n+'" aria-pressed="'+(g&&right)+'"'+(g?' disabled':'')+'>'+(n>0?'+':n<0?'−':'')+Math.abs(n)+'°</button>';}).join('');
if(K.side==='other'){put(mtns,'This is another Julia set. Tap The Julia set, through λ to come back.','呢個係另一個 Julia 集合。撳「Julia 集合，經過 λ」返嚟。');return;}
if(!g){put(mtns,'Which way is the Julia set turned to match? Turn the white ticks onto the amber ones (+ is anticlockwise), then pick.','Julia 集合要轉幾多先對得上？將白色刻度轉去黃色刻度上面（+ 係逆時針），再揀。');return;}
put(mtns,(K.right?'Right: ':'Not '+String(K.guess).replace('-','−')+'°: ')+'arg λ = '+S.deg+'°. The Julia set is now painted turned by '+S.deg+'° too, and its white ticks sit on the amber ones.',(K.right?'啱：':'唔係 '+String(K.guess).replace('-','−')+'°：')+'arg λ = '+S.deg+'°。Julia 集合而家都轉埋 '+S.deg+'° 先畫，白色刻度坐正喺黃色刻度上面。');
var gaps=S.depths.map(function(x){return gapDeg(x.mismatch);});
put(mtnr,'Worst gap between a white tick and its amber one, turned by arg λ: depth 1 '+gaps[0]+', depth 2 '+gaps[1]+', depth 3 '+gaps[2]+' (on show: depth '+(K.depth+1)+'). Zoom in and the two pictures match closer: the stretch '+st+' and the turn '+S.deg+'° hold at every depth.','白色刻度同佢嗰個黃色刻度，轉咗 arg λ 之後最大嘅差：深度 1 '+gaps[0]+'，深度 2 '+gaps[1]+'，深度 3 '+gaps[2]+'（而家：深度 '+(K.depth+1)+'）。愈放大兩幅圖對得愈埋：拉長 '+st+' 倍、轉 '+S.deg+'°，每個深度都一樣。');}
function twins(L){var K=L.twin,J=K.J,A=K.A,i;
for(i=0;i<mtwcp.length;i++){var d=mtwcp[i].dataset;mtwcp[i].setAttribute('aria-pressed',String(+d.k===K.c.k&&+d.n===K.c.n&&K.picked));}
for(i=0;i<mtwp.length;i++){var e=mtwp[i].dataset;mtwp[i].setAttribute('aria-pressed',String(+e.k===K.f.k&&+e.n===K.f.n&&K.forkPicked));}
for(i=0;i<mtwsd.length;i++)mtwsd[i].setAttribute('aria-pressed',String(mtwsd[i].dataset.side===K.side));
$('mTwinWait').hidden=!K.pending;mtws.hidden=!!K.pending;if(K.pending){mtwg.hidden=mtwr.hidden=true;put(mtwi,'','');return;}
mtwg.hidden=!J;mtwr.hidden=!J||!K.guess;
if(!J){put(mtwi,'','');put(mtws,'Pick a small copy and a fork.','揀一個細複製品同一個分叉。');return;}
var X=J.X,C=X.C,lo=C.lo.join('/'),hi=C.hi.join('/'),nm=FORKB[K.f.k+'.'+K.f.n],q=X.count,rays=X.Ts.map(function(T){return T.k+'/'+T.n;}),en=rays.join(', '),zh=rays.join('、'),an=A?A.n:q;
put(mtwi,'Rung 16 counted '+an+' arms round the copy\'s fork c = '+cz(X.point)+' (the copy between '+lo+' and '+hi+', its twin of '+nm[0]+'). Now keep that c fixed and open its Julia set: every pixel is a starting z, hopping z → z² + c. Zoom on z = c, at the same zoom: the dashed circle is the same size, and the amber lines are the Julia set\'s own rays, at the same angles ('+en+'), coming in to z = c.','第 16 級喺複製品嘅分叉 c = '+cz(X.point)+' 數到 '+an+' 支（'+lo+' 同 '+hi+' 之間嘅複製品，'+nm[1]+'嘅孖生）。而家將呢個 c 固定，打開佢嘅 Julia 集合：每粒像素係起點 z，跳 z → z² + c。放大 z = c，放大倍數一樣：虛線圈一樣大，黃色線係 Julia 集合自己嘅射線，角度一樣（'+zh+'），落喺 z = c。');
mtwg.innerHTML=J.choices.map(function(n){var me=K.guess===n,right=n===J.n,cls='guess'+(K.guess&&me&&!right?' miss':'');return '<button type="button" class="'+cls+'" data-n="'+n+'" aria-pressed="'+(!!K.guess&&right)+'"'+(K.guess?' disabled':'')+'>'+n+(window.__zh?' 支':' arms')+'</button>';}).join('');
if(!K.guess){put(mtws,K.side==='julia'?'How many arms meet at z = c in this Julia set (white dot)? Count them on screen, then pick.':K.side==='mandel'?'This is the Mandelbrot set round c, where rung 16 counted '+an+' arms. Fly to the Julia set: how many arms meet at z = c there?':'This is another Julia set. Tap The Julia set at z = c to come back: how many arms meet at z = c?',K.side==='julia'?'喺呢個 Julia 集合，z = c（白點）有幾多支交匯？喺螢幕上數吓，再揀。':K.side==='mandel'?'呢度係 c 附近嘅 Mandelbrot 集合，第 16 級數過有 '+an+' 支。飛去 Julia 集合：z = c 嗰度有幾多支交匯？':'呢個係另一個 Julia 集合。撳「Julia 集合，z = c」返嚟：z = c 有幾多支交匯？');return;}
put(mtws,(K.right?'Right: ':'Not '+K.guess+': ')+J.n+' arms in the Julia set at z = c, numbered 1 to '+J.n+' — as many as the Mandelbrot set has at c: '+an+' (rung 16).',(K.right?'啱：':'唔係 '+K.guess+'：')+'Julia 集合喺 z = c 有 '+J.n+' 支，編咗 1 至 '+J.n+' 號 — 同 Mandelbrot 集合喺 c 一樣多：'+an+' 支（第 16 級）。');
put(mtwr,'In the Julia set the walk round the circle meets it '+J.crossings+' times (light dots): arms and hairs. The '+q+' rays at the same angles cut the circle into '+q+' pieces (amber ticks), one arm and its hairs in each: '+J.n+' arms. Tap The Mandelbrot set at c: the same circle meets the set '+(A?A.crossings:q)+' times there, '+an+' arms. The two pictures are not one picture, but near c each is the other turned and rescaled, and the arms match one for one.','喺 Julia 集合，繞住個圈行一轉，碰到佢 '+J.crossings+' 次（淺色點）：支同毛。角度一樣嗰 '+q+' 條射線將個圈切成 '+q+' 段（黃色刻度），每段一條支連埋佢啲毛：'+J.n+' 支。撳「Mandelbrot 集合，c」：同一個圈喺嗰度碰到集合 '+(A?A.crossings:q)+' 次，'+an+' 支。兩幅圖唔係同一幅，但喺 c 附近，一幅係另一幅轉咗、縮放咗，啲支一條對一條。');}
var ex=M.mount({canvas:cv,over:$('orbit'),stage:$('stage'),onLadder:function(L){mLadder(L);},onView:function(v){
var j=!!v.j,rz=v.z/(j?M.JULIA_HOME.z:1);zn.textContent=(j?'Julia ':'')+fmt(rz)+'×';var d=Math.min(16,Math.max(3,Math.ceil(Math.log10(Math.max(1,v.z)))+3));
co.textContent=j?'c = '+v.cx+(v.cy<0?' − ':' + ')+Math.abs(v.cy)+'i':cplx(v.x,v.y,d);lim.hidden=v.z<M.MAX_ZOOM;
jb.setAttribute('aria-pressed',String(j));jl.dataset.en=JL.en[+j];jl.dataset.zh=JL.zh[+j];jl.textContent=window.__zh?JL.zh[+j]:JL.en[+j];
aim.hidden=j;note.hidden=!j;cv.setAttribute('aria-label',j?'Julia set for c = '+cplx(v.cx,v.cy,6)+'. Drag to move, pinch or scroll to zoom, tap to zoom in. Keyboard: arrow keys move, plus and minus zoom, 0 shows the whole Julia set, J returns to the Mandelbrot set.':'Mandelbrot set explorer. Drag to move, pinch or scroll to zoom, tap to zoom in, long-press to open the Julia set of that point. Keyboard: arrow keys move, plus and minus zoom, 0 shows the whole set, J opens the Julia set at the centre (J again returns).');}});
$('zIn').addEventListener('click',ex.zoomIn);$('zOut').addEventListener('click',ex.zoomOut);$('zHome').addEventListener('click',ex.home);jb.addEventListener('click',ex.julia);
mdB.addEventListener('click',function(){ex.setLadder(ex.ladder().md?0:1);});mR1B.addEventListener('click',function(){ex.setLadder(1);});mR2B.addEventListener('click',function(){ex.setLadder(2);});mR3B.addEventListener('click',function(){ex.setLadder(3);});mR4B.addEventListener('click',function(){ex.setLadder(4);});mR5B.addEventListener('click',function(){ex.setLadder(5);});mR6B.addEventListener('click',function(){ex.setLadder(6);});mR7B.addEventListener('click',function(){ex.setLadder(7);});mR8B.addEventListener('click',function(){ex.setLadder(8);});mR9B.addEventListener('click',function(){ex.setLadder(9);});mR10B.addEventListener('click',function(){ex.setLadder(10);});mR11B.addEventListener('click',function(){ex.setLadder(11);});mR12B.addEventListener('click',function(){ex.setLadder(12);});mR13B.addEventListener('click',function(){ex.setLadder(13);});mR14B.addEventListener('click',function(){ex.setLadder(14);});mR15B.addEventListener('click',function(){ex.setLadder(15);});mR16B.addEventListener('click',function(){ex.setLadder(16);});mR17B.addEventListener('click',function(){ex.setLadder(17);});mR18B.addEventListener('click',function(){ex.setLadder(18);});mR19B.addEventListener('click',function(){ex.setLadder(19);});mR20B.addEventListener('click',function(){ex.setLadder(20);});mR21B.addEventListener('click',function(){ex.setLadder(21);});mR22B.addEventListener('click',function(){ex.setLadder(22);});mR23B.addEventListener('click',function(){ex.setLadder(23);});mR24B.addEventListener('click',function(){ex.setLadder(24);});mR25B.addEventListener('click',function(){ex.setLadder(25);});mR26B.addEventListener('click',function(){ex.setLadder(26);});mR27B.addEventListener('click',function(){ex.setLadder(27);});mR28B.addEventListener('click',function(){ex.setLadder(28);});mR29B.addEventListener('click',function(){ex.setLadder(29);});mR30B.addEventListener('click',function(){ex.setLadder(30);});mR31B.addEventListener('click',function(){ex.setLadder(31);});mR32B.addEventListener('click',function(){ex.setLadder(32);});
for(var ji=0;ji<mjp.length;ji++)mjp[ji].addEventListener('click',function(){var d=this.dataset;ex.jbPick({p:+d.p,q:+d.q,b:d.b?+d.b:null});});
for(var ri=0;ri<mrp.length;ri++)mrp[ri].addEventListener('click',function(){ex.rayPick({p:+this.dataset.p,q:+this.dataset.q});});
for(var wi=0;wi<mwp.length;wi++)mwp[wi].addEventListener('click',function(){ex.wakePick({p:+this.dataset.p,q:+this.dataset.q});});
mwg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.wakeGuess(+t.dataset.k);});
for(var ai=0;ai<map11.length;ai++)map11[ai].addEventListener('click',function(){ex.landPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var si=0;si<mast.length;si++)mast[si].addEventListener('click',function(){ex.landStep(+this.dataset.dk,+this.dataset.dn);});
mag11.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.landGuess(t.dataset.g);});
for(var pi12=0;pi12<mpp.length;pi12++)mpp[pi12].addEventListener('click',function(){ex.pairPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var ps12=0;ps12<mpst.length;ps12++)mpst[ps12].addEventListener('click',function(){ex.pairStep(+this.dataset.dk,+this.dataset.dn);});
mpg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.pairGuess([+t.dataset.k,+t.dataset.n]);});
for(var ci13=0;ci13<mcp.length;ci13++)mcp[ci13].addEventListener('click',function(){ex.copyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var ti13=0;ti13<mtp.length;ti13++)mtp[ti13].addEventListener('click',function(){ex.tunePick({k:+this.dataset.k,n:+this.dataset.n});});
mcg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.tuneGuess(+t.dataset.n);});
for(var ck14=0;ck14<mkcp.length;ck14++)mkcp[ck14].addEventListener('click',function(){ex.tipCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var tk14=0;tk14<mkp.length;tk14++)mkp[tk14].addEventListener('click',function(){ex.tipPick({k:+this.dataset.k,n:+this.dataset.n});});
mkg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.tipGuess(+t.dataset.n);});
for(var ck15=0;ck15<mfkcp.length;ck15++)mfkcp[ck15].addEventListener('click',function(){ex.forkCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk15=0;fk15<mfkp.length;fk15++)mfkp[fk15].addEventListener('click',function(){ex.forkPick({k:+this.dataset.k,n:+this.dataset.n});});
mfkg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.forkGuess(+t.dataset.n);});
for(var ck16=0;ck16<mamcp.length;ck16++)mamcp[ck16].addEventListener('click',function(){ex.armsCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk16=0;fk16<mamp.length;fk16++)mamp[fk16].addEventListener('click',function(){ex.armsForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var sd16=0;sd16<mamsd.length;sd16++)mamsd[sd16].addEventListener('click',function(){ex.armsSide(this.dataset.side);});
mamg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.armsGuess(+t.dataset.n);});
for(var ck17=0;ck17<mtwcp.length;ck17++)mtwcp[ck17].addEventListener('click',function(){ex.twinCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk17=0;fk17<mtwp.length;fk17++)mtwp[fk17].addEventListener('click',function(){ex.twinForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var sd17=0;sd17<mtwsd.length;sd17++)mtwsd[sd17].addEventListener('click',function(){ex.twinSide(this.dataset.side);});
mtwg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.twinGuess(+t.dataset.n);});
for(var ck19=0;ck19<mwgcp.length;ck19++)mwgcp[ck19].addEventListener('click',function(){ex.wiggleCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk19=0;fk19<mwgp.length;fk19++)mwgp[fk19].addEventListener('click',function(){ex.wiggleForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var sd19=0;sd19<mwgsd.length;sd19++)mwgsd[sd19].addEventListener('click',function(){ex.wiggleSide(this.dataset.side);});
for(var zm19=0;zm19<mwgz.length;zm19++)mwgz[zm19].addEventListener('click',function(){ex.wiggleZoom(+this.dataset.k);});
mwgg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.wiggleGuess(t.dataset.id);});
for(var ck20=0;ck20<mwdcp.length;ck20++)mwdcp[ck20].addEventListener('click',function(){ex.rateCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk20=0;fk20<mwdp.length;fk20++)mwdp[fk20].addEventListener('click',function(){ex.rateForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd20=0;dd20<mwdd.length;dd20++)mwdd[dd20].addEventListener('click',function(){ex.rateFly(+this.dataset.d);});
mwdg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.rateGuess(t.dataset.id);});
for(var ck21=0;ck21<mlgcp.length;ck21++)mlgcp[ck21].addEventListener('click',function(){ex.logCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk21=0;fk21<mlgp.length;fk21++)mlgp[fk21].addEventListener('click',function(){ex.logForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd21=0;dd21<mlgd.length;dd21++)mlgd[dd21].addEventListener('click',function(){ex.logFly(+this.dataset.d);});
mlgg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.logGuess(t.dataset.id);});
for(var ck22=0;ck22<mstcp.length;ck22++)mstcp[ck22].addEventListener('click',function(){ex.startCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk22=0;fk22<mstp.length;fk22++)mstp[fk22].addEventListener('click',function(){ex.startForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd22=0;dd22<mstd.length;dd22++)mstd[dd22].addEventListener('click',function(){ex.startFly(+this.dataset.d);});
mstg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.startGuess(t.dataset.id);});
for(var ck23=0;ck23<msccp.length;ck23++)msccp[ck23].addEventListener('click',function(){ex.secondCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk23=0;fk23<mscp.length;fk23++)mscp[fk23].addEventListener('click',function(){ex.secondForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd23=0;dd23<mscd.length;dd23++)mscd[dd23].addEventListener('click',function(){ex.secondFly(+this.dataset.d);});
mscg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.secondGuess(t.dataset.id);});
for(var ck24=0;ck24<mrccp.length;ck24++)mrccp[ck24].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk24=0;fk24<mrcp.length;fk24++)mrcp[fk24].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd24=0;dd24<mrcd.length;dd24++)mrcd[dd24].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mrcg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.reachGuess(t.dataset.id);});
for(var ck25=0;ck25<mthcp.length;ck25++)mthcp[ck25].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk25=0;fk25<mthp.length;fk25++)mthp[fk25].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd25=0;dd25<mthd.length;dd25++)mthd[dd25].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mthg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.thirdGuess(t.dataset.id);});
for(var ck26=0;ck26<mpecp.length;ck26++)mpecp[ck26].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk26=0;fk26<mpep.length;fk26++)mpep[fk26].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd26=0;dd26<mped.length;dd26++)mped[dd26].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mpeg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.pastGuess(t.dataset.id);});
for(var ck27=0;ck27<mwhcp.length;ck27++)mwhcp[ck27].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk27=0;fk27<mwhp.length;fk27++)mwhp[fk27].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd27=0;dd27<mwhd.length;dd27++)mwhd[dd27].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mwhg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.wholeGuess(t.dataset.id);});
for(var ck28=0;ck28<mfncp.length;ck28++)mfncp[ck28].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk28=0;fk28<mfnp.length;fk28++)mfnp[fk28].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd28=0;dd28<mfnd.length;dd28++)mfnd[dd28].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
for(var ck29=0;ck29<mlvcp.length;ck29++)mlvcp[ck29].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk29=0;fk29<mlvp.length;fk29++)mlvp[fk29].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd29=0;dd29<mlvd.length;dd29++)mlvd[dd29].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mlvg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.leaveGuess(t.dataset.id);});
for(var ck30=0;ck30<msgcp.length;ck30++)msgcp[ck30].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk30=0;fk30<msgp.length;fk30++)msgp[fk30].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd30=0;dd30<msgd.length;dd30++)msgd[dd30].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
msgg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.signGuess(t.dataset.id);});
for(var ck31=0;ck31<mcvcp.length;ck31++)mcvcp[ck31].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk31=0;fk31<mcvp.length;fk31++)mcvp[fk31].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd31=0;dd31<mcvd.length;dd31++)mcvd[dd31].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mcvg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.curveGuess(t.dataset.id);});
for(var ck32=0;ck32<mfrcp.length;ck32++)mfrcp[ck32].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk32=0;fk32<mfrp.length;fk32++)mfrp[fk32].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd32=0;dd32<mfrd.length;dd32++)mfrd[dd32].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mfrg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.finerGuess(t.dataset.id);});
mR33B.addEventListener('click',function(){ex.setLadder(33);});
for(var ck33=0;ck33<msvcp.length;ck33++)msvcp[ck33].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk33=0;fk33<msvp.length;fk33++)msvp[fk33].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd33=0;dd33<msvd.length;dd33++)msvd[dd33].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
msvg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.solvedGuess(t.dataset.id);});
mR34B.addEventListener('click',function(){ex.setLadder(34);});
for(var ck34=0;ck34<mfocp.length;ck34++)mfocp[ck34].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk34=0;fk34<mfop.length;fk34++)mfop[fk34].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd34=0;dd34<mfod.length;dd34++)mfod[dd34].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mfog.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.fourthGuess(t.dataset.id);});
mR35B.addEventListener('click',function(){ex.setLadder(35);});
for(var ck35=0;ck35<mewcp.length;ck35++)mewcp[ck35].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk35=0;fk35<mewp.length;fk35++)mewp[fk35].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd35=0;dd35<mewd.length;dd35++)mewd[dd35].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mewg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.etaGuess(t.dataset.id);});
mR36B.addEventListener('click',function(){ex.setLadder(36);});
for(var ck36=0;ck36<mepcp.length;ck36++)mepcp[ck36].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk36=0;fk36<mepp.length;fk36++)mepp[fk36].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd36=0;dd36<mepd.length;dd36++)mepd[dd36].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mepg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.epsGuess(t.dataset.id);});
mR37B.addEventListener('click',function(){ex.setLadder(37);});
for(var ck37=0;ck37<mrlcp.length;ck37++)mrlcp[ck37].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk37=0;fk37<mrlp.length;fk37++)mrlp[fk37].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd37=0;dd37<mrld.length;dd37++)mrld[dd37].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mrlg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.rulerGuess(t.dataset.id);});
mR38B.addEventListener('click',function(){ex.setLadder(38);});
for(var ck38=0;ck38<mlmcp.length;ck38++)mlmcp[ck38].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk38=0;fk38<mlmp.length;fk38++)mlmp[fk38].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd38=0;dd38<mlmd.length;dd38++)mlmd[dd38].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mlmg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.limitGuess(t.dataset.id);});
mR39B.addEventListener('click',function(){ex.setLadder(39);});
for(var ck39=0;ck39<mbtcp.length;ck39++)mbtcp[ck39].addEventListener('click',function(){ex.reachCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk39=0;fk39<mbtp.length;fk39++)mbtp[fk39].addEventListener('click',function(){ex.reachForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var dd39=0;dd39<mbtd.length;dd39++)mbtd[dd39].addEventListener('click',function(){ex.reachFly(+this.dataset.i);});
mbtg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.bothGuess(t.dataset.id);});
mfng.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.fineGuess(t.dataset.id);});
for(var ck18=0;ck18<mtncp.length;ck18++)mtncp[ck18].addEventListener('click',function(){ex.turnCopyPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var fk18=0;fk18<mtnp.length;fk18++)mtnp[fk18].addEventListener('click',function(){ex.turnForkPick({k:+this.dataset.k,n:+this.dataset.n});});
for(var sd18=0;sd18<mtnsd.length;sd18++)mtnsd[sd18].addEventListener('click',function(){ex.turnSide(this.dataset.side);});
for(var dp18=0;dp18<mtndp.length;dp18++)mtndp[dp18].addEventListener('click',function(){ex.turnDepthPick(+this.dataset.d);});
mtng.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.turnGuess(+t.dataset.n);});
mro.addEventListener('click',function(){var L=ex.ladder();if(L.ray&&L.ray.open)ex.julia();else ex.rayOpenJulia();});
$('mRayHop').addEventListener('click',function(){ex.rayHop(1);});$('mRayBack').addEventListener('click',function(){ex.rayHop(0);});
[mrg1,mrg2].forEach(function(el){el.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.rayGuess(+t.dataset.i,t.dataset.f);});});
mjo.addEventListener('click',function(){var L=ex.ladder();if(L.jb&&L.jb.open)ex.julia();else ex.jbOpenJulia();});
mjg.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.guess(+t.dataset.n);});
for(var pi=0;pi<mpar.length;pi++)mpar[pi].addEventListener('click',function(){ex.bobTo({p:+this.dataset.p,q:+this.dataset.q});});
for(var ki=0;ki<mkid.length;ki++)mkid[ki].addEventListener('click',function(){ex.bobChild(+this.dataset.b);});
mbg7.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.guess(+t.dataset.n);});
for(var fi=0;fi<mfl.length;fi++)mfl[fi].addEventListener('click',function(){ex.flyTo(+this.dataset.q);});
mab.addEventListener('click',function(){ex.setArms(mab.getAttribute('aria-pressed')!=='true');});
mfb.addEventListener('click',function(){ex.findBetween();});mfab.addEventListener('click',function(){ex.setArms(mfab.getAttribute('aria-pressed')!=='true');});
mgu.addEventListener('click',function(e){var t=e.target.closest('.guess');if(t&&!t.disabled)ex.guess(+t.dataset.n);});
mag.addEventListener('click',function(e){var t=e.target.closest('.again');if(t)ex.findBetween(t.dataset.f.split('.').map(Number));});
mbb.addEventListener('click',function(){ex.setBanded(mbb.getAttribute('aria-pressed')!=='true');});
mnb.addEventListener('click',function(){ex.setNight(mnb.getAttribute('aria-pressed')!=='true');});
function more(){var L=ex.ladder();if(L.k>=L.maxK)ex.restart();else ex.hop(1);}
mhm.addEventListener('click',more);msm.addEventListener('click',more);mhl.addEventListener('click',function(){ex.hop(-1);});msl.addEventListener('click',function(){ex.hop(-1);});mha.addEventListener('click',function(){ex.hop(Infinity);});
$('langBtn').addEventListener('click',function(){setTimeout(function(){mLadder(lastL);},0);});
var rzT=0;window.addEventListener('resize',function(){clearTimeout(rzT);rzT=setTimeout(function(){if(lastL.md===3)mLadder(lastL);},150);});}));
