import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
const root=path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const modules=process.env.RUNTIME_NODE_MODULES;
const skill=process.env.PRESENTATIONS_SKILL;
if(!modules||!skill)throw new Error('Set RUNTIME_NODE_MODULES and PRESENTATIONS_SKILL to the bundled runtime and skill directories.');
const require=createRequire(path.join(modules,'resolve.cjs'));
const {Presentation,PresentationFile}=await import(pathToFileURL(require.resolve('@oai/artifact-tool')));
const {defineLayoutSlot,fillLayoutSlot,addSlideNumber}=await import(pathToFileURL(path.join(skill,'container_tools/native_layout_slots.mjs')));
const {makeSpeakerNotesParagraphs,finalizePresentation}=await import(pathToFileURL(path.join(skill,'container_tools/artifact_tool_utils.mjs')));
const out=path.join(root,'tmp/slides');await fs.mkdir(out,{recursive:true});
const deck=Presentation.create({slideSize:{width:1280,height:720}});
const C={bg:'#10121B',fg:'#F1F3EB',muted:'#B9BDCA',lime:'#D5FC80',pink:'#F3A9D8',line:'#51576B',panel:'#24293A'};
const font='Arial';
function text(s,name,value,x,y,w,h,size=20,color=C.fg,bold=false){const a=s.shapes.add({name,geometry:'textbox',position:{left:x,top:y,width:w,height:h},fill:'none',line:{style:'solid',fill:'none',width:0}});a.text=value;a.text.style={fontFamily:font,fontSize:`${size}pt`,color,bold,insets:0,verticalAlignment:'top'};return a;}
function rect(s,x,y,w,h,fill=C.panel){return s.shapes.add({geometry:'rect',position:{left:x,top:y,width:w,height:h},fill,line:{style:'solid',fill:'none',width:0}});}
async function image(s,file,x,y,w,h,fit='contain'){const b=await fs.readFile(path.join(root,file));s.images.add({blob:b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),contentType:'image/png',fit,alt:path.basename(file),position:{left:x,top:y,width:w,height:h}});}
function notes(s,cues,sources=[]){s.speakerNotes.text=makeSpeakerNotesParagraphs({cues,sources});}
const master=deck.masters.add('Body master');master.background.fill=C.bg;
addSlideNumber(master,{position:{left:1190,top:675,width:32,height:20},style:{fontFamily:font,fontSize:'10pt',color:C.muted,insets:0}});
text(master,'Project footer','АСТЕРИОН / РТУ МИРЭА',60,677,700,20,10,C.muted);
const layout=deck.layouts.add('Body');layout.setParentLayoutId(master.id);
const title=defineLayoutSlot(layout,{name:'Title',type:'title',index:0,position:{left:60,top:46,width:1160,height:65},style:{fontFamily:font,fontSize:'32pt',bold:true,color:C.fg,insets:0}});
function slide(t){const s=deck.slides.add({layoutId:layout.id});s.background.fill=C.bg;fillLayoutSlot(s,title,t);return s;}
function line(s,y){s.shapes.add({geometry:'line',position:{left:60,top:y,width:1160,height:0},fill:'none',line:{style:'solid',fill:C.line,width:1}});}
function node(s,value,x,y,w=250,h=95){const a=rect(s,x,y,w,h);a.text=value;a.text.style={fontFamily:font,fontSize:'19pt',color:C.fg,insets:16,alignment:'center',verticalAlignment:'middle'};return a;}
function arrow(s,a,b,fromSide='right',toSide='left'){s.shapes.connect(a,b,{kind:'elbow',fromSide,toSide,line:{style:'solid',fill:C.lime,width:3},tail:{type:'triangle',width:'sm',length:'sm'}});}
let s=deck.slides.add();s.background.fill=C.bg;
await image(s,'docs/figures/cover-scene.png',720,0,560,720,'cover');
text(s,'Cover kicker','КУРСОВАЯ РАБОТА',60,58,620,30,14,C.lime);
text(s,'Title','AR-рекламный\nплакат с активацией\nпо QR-коду\nи анимацией',60,140,640,310,42,C.fg,true);
text(s,'Author','[ФИО студента]\n[Группа]',60,500,630,65,18,C.muted);
text(s,'Supervisor','Руководитель: [ФИО руководителя]',60,590,630,35,16,C.muted);
const date=text(s,'Date','Москва, 2026',60,655,400,28,14,C.muted);date.text.italic=true;
notes(s,['Представить цель: связать бумажный рекламный носитель с интерактивной сценой в браузере смартфона.','«АСТЕРИОН» является вымышленным планетарием, разработанной для учебной демонстрации.'],['Индивидуальное задание, 14.09.2026. Пояснительная записка, введение.']);

s=slide('Цель: оживить рекламный плакат');
text(s,'Goal','Открыть анимированную сцену\nсо смартфона без установки приложения',60,160,1080,120,30,C.lime,true);
line(s,320);text(s,'Panel heading','Что получает посетитель',60,365,520,45,22,C.fg,true);text(s,'Body','Переход по QR-коду\nПривязку сцены к плакату\nУправление анимацией',60,435,520,155,22,C.muted);
text(s,'Panel heading','Что демонстрирует проект',700,365,520,45,22,C.fg,true);text(s,'Body','Работу камеры и маркера\nПовторное использование 3D-сцены\nПубликацию статического приложения',700,435,520,155,22,C.muted);
notes(s,['Объяснить, что успех сценария определяется всей последовательностью: открыть ссылку, разрешить камеру, найти маркер и увидеть анимацию.'],['Пояснительная записка, разделы 1.1 и 2.2.']);

s=slide('Аудитория и условия запуска');
text(s,'Panel heading','Посетитель планетария',60,170,520,50,24,C.lime,true);text(s,'Body','Смартфон с камерой\nОбычный браузер\nКороткое взаимодействие с плакатом',60,250,520,170,24);
text(s,'Panel heading','Демонстрация на защите',700,170,520,50,24,C.pink,true);text(s,'Body','Плакат на бумаге или втором экране\nHTTPS для доступа к камере\n3D-просмотр при отсутствии камеры',700,250,520,170,24);
text(s,'Qualification','Реальную совместимость Android и iOS нужно подтвердить натурными испытаниями',60,540,1140,70,20,C.muted);
notes(s,['Показать, что при одном устройстве требуется печатный маркер. Изображение маркера на том же экране не может служить целью его камеры.'],['Пояснительная записка, раздел 2.1. MDN: https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia']);

s=slide('Выбранный инструментарий');
const tech=[['Three.js 0.159.0','Геометрия, освещение и анимация'],['AR.js 3.4.7','Распознавание «Сатурн» и положение сцены'],['HTML, CSS, JavaScript','Интерфейс и управление камерой'],['GitHub Pages','Раздача приложения и материалов по HTTPS']];
tech.forEach(([a,b],i)=>{const y=170+i*105;text(s,'Technology',a,60,y,400,42,24,C.lime,true);text(s,'Responsibility',b,500,y,700,70,22);line(s,y+80);});
notes(s,['Обосновать выбор прямого Three.js: единый модуль используется в трех режимах. Библиотеки хранятся локально в репозитории.','WebXR не является обязательной зависимостью этого маркерного сценария.'],['https://ar-js-org.github.io/AR.js-Docs/','https://threejs.org/docs/','https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages']);

s=slide('QR открывает сайт, «Сатурн» задает положение');
const steps=['Сканирование\nQR-кода','Запуск страницы\nи камеры','Распознавание\nмаркера «Сатурн»','Просмотр\nанимации'];let nodes=steps.map((v,i)=>node(s,v,60+i*300,210,260,120));for(let i=0;i<3;i++)arrow(s,nodes[i],nodes[i+1]);
await image(s,'assets/asterion-marker.png',860,390,180,180);text(s,'Body','После перехода по ссылке пользователь\nнаводит камеру на квадрат «Сатурн».\n\nQR и маркер выполняют разные задачи.',60,420,730,180,24,C.muted);
notes(s,['Пояснить ключевое ограничение: QR-код не отслеживается как пространственный якорь. Два этапа явно подписаны на плакате.'],['Пояснительная записка, разделы 1.1 и 2.4. https://ar-js-org.github.io/AR.js-Docs/marker-based/']);

s=slide('Одна сцена для AR и демонстрации');
const a=node(s,'Камера\nHTMLVideoElement',60,190,300,110),b=node(s,'AR.js\nМатрица маркера',490,190,300,110),c=node(s,'Three.js\nВиртуальная сцена',920,190,300,110);arrow(s,a,b);arrow(s,b,c);
const d=node(s,'scene.js\nГеометрия и анимация',920,450,300,110);arrow(s,d,c,'top','bottom');
text(s,'Body','ar.js управляет запуском,\nошибками и ресурсами',60,470,350,90,21,C.muted);text(s,'Body','Режим 3D использует\nвиртуальную камеру',490,470,350,90,21,C.muted);
notes(s,['Объяснить, что различается камера и положение корневой группы. Сама художественная модель не копируется в отдельные реализации.'],['Исходный код src/ar.js и src/scene.js. Пояснительная записка, раздел 3.1.']);

s=slide('Анимация и управление');
await image(s,'docs/screenshots/demo.png',60,155,750,470);
text(s,'Panel heading','Процедурная геометрия',860,175,360,70,23,C.lime,true);text(s,'Body','Планета, кольцо, спутник\nОрбитальное движение\nПауза и скорость\nМасштаб и цвет',860,280,360,240,22);
notes(s,['Продемонстрировать паузу: она останавливает внутреннее время сцены, но не распознавание маркера.','Формула орбиты: x = r cos(ωt), z = r sin(ωt). Это художественная анимация без физического расчета.'],['src/scene.js. Пояснительная записка, раздел 3.4.']);

s=slide('Управление жизненным циклом камеры');
const states=[['Явный запуск','Камера включается только после нажатия кнопки'],['Понятная ошибка','Отказ доступа, занятое устройство, отсутствие камеры'],['Остановка потока','Выход, скрытие вкладки и переход в 3D'],['Защита от гонок','Поздний ответ старого запуска не меняет новый режим']];
states.forEach(([h,t],i)=>{const y=165+i*110;text(s,'Panel heading',h,60,y,400,45,23,C.lime,true);text(s,'Body',t,500,y,700,80,22);});
notes(s,['Привести пример гонки: пользователь включает камеру, переходит в 3D и только затем дает разрешение. Старый поток должен сразу остановиться.','Видео не записывается и не отправляется приложением на сервер.'],['src/ar.js, счетчик epoch и функция clean. Пояснительная записка, раздел 3.2.']);

s=slide('Результаты автоматических проверок');
text(s,'Unit count','6',60,160,220,130,76,C.lime,true);text(s,'Unit label','модульных тестов',60,300,460,55,26);
text(s,'Browser count','7',700,160,220,130,76,C.pink,true);text(s,'Browser label','групп браузерных проверок',700,300,520,65,26);
line(s,400);text(s,'Body','QR декодируется в правильный адрес\n«Сатурн» обнаруживается и теряется\nКамера останавливается после переключения',60,445,1100,150,24);
text(s,'Qualification','Chrome, искусственный видеопоток, мобильная область 390 × 844. Это не испытание физического смартфона.',60,625,1130,32,12,C.muted);
notes(s,['Сообщить условия проверки до демонстрации результата. Синтетический поток подтверждает работу интеграции, но не устойчивость к бликам и автофокусу.'],['docs/browser-results.json, 04.12.2026. tests/state.test.js.']);

s=slide('Результат и дальнейшая приемка');
text(s,'Panel heading','Готово',60,180,520,50,26,C.lime,true);text(s,'Body','WebAR-приложение\nПлакат A4 с QR и «Сатурн»\nОтчет и пояснительная записка\nРедактируемая презентация',60,265,520,245,24);
text(s,'Panel heading','Следующий этап',700,180,520,50,26,C.pink,true);text(s,'Body','Проверить реальные Android и iPhone\nИзмерить устойчивость распознавания\nЗаполнить шаблоны документов\nПолучить настоящий отчет антиплагиата',700,265,520,245,23);
notes(s,['Не заявлять измеренные FPS или процент оригинальности: таких данных нет.','Сформулировать вывод: маркерный WebAR позволяет выполнить заданный сценарий в статическом веб-приложении.'],['Пояснительная записка, заключение и приложение Б.']);

s=slide('Демонстрация приложения');
await image(s,'assets/poster-preview.png',60,140,360,510);
text(s,'Panel heading','Откройте QR-код на смартфоне',490,190,730,60,28,C.lime,true);text(s,'Body','Разрешите камеру\nНаведите на «Сатурн» внизу плаката\nПопробуйте паузу, скорость и масштаб',490,300,730,185,26);
const link=text(s,'Project link','sabirkekw.github.io/MIREA_Coursework6sem',490,560,730,65,21,C.muted);link.hyperlink={uri:'https://sabirkekw.github.io/MIREA_Coursework6sem/',isExternal:true};
notes(s,['Перед защитой открыть плакат в отдельной вкладке на весь экран. При отсутствии камеры показать режим 3D и объяснить его ограничение.'],['materials/poster.pdf. Страница ar.html.']);

await (await PresentationFile.exportPptx(deck)).save(path.join(out,'candidate.pptx'));
for(let i=0;i<deck.slides.items.length;i++){const blob=await deck.export({slide:deck.slides.items[i],format:'png',scale:1});await fs.writeFile(path.join(out,`slide-${String(i+1).padStart(2,'0')}.png`),new Uint8Array(await blob.arrayBuffer()));}
const finalPath=path.join(root,'materials/presentation.pptx');
await finalizePresentation({workspaceDir:root,candidatePath:path.join(out,'candidate.pptx'),finalPath,pythonExecutable:process.env.RUNTIME_PYTHON,integrityValidatorPath:path.join(skill,'container_tools/inspect_presentation_package_integrity.py'),layoutValidatorPath:path.join(skill,'container_tools/inspect_presentation_layout_geometry.py'),layoutArgs:['--expected-slide-size-emu','12192000,6858000','--validate-bullet-geometry'],fontPolicy:{basis:'design',families:[font]},verifyArtifactToolImport:true,receiptPath:path.join(out,`validation-${Date.now()}.json`)});
console.log(`Created ${deck.slides.items.length} editable slides: ${finalPath}`);
