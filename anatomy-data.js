(() => {
'use strict';
const structure={
 brain:['脑','Brain',0], eyes:['眼球','Eyeball'],innerEar:['中耳与内耳','Middle and inner ear'],sinus:['鼻腔与鼻窦','Nasal cavity and paranasal sinuses'],jawbone:['下颌骨与颞下颌关节','Mandible and temporomandibular joint'],teeth:['牙齿与牙龈','Teeth and gums'],tongue:['舌','Tongue'],
 pharynx:['咽与喉','Pharynx and larynx'],thyroid:['甲状腺','Thyroid gland'],trachea:['气管与支气管','Trachea and bronchi'],cervical:['颈椎','Cervical spine'],
 lungs:['肺','Lungs',1],heart:['心脏','Heart',2],breast:['乳腺与胸壁软组织','Breast and chest-wall tissues'],sternum:['胸骨与肋软骨','Sternum and costal cartilages'], ribs:['肋骨与肋间肌','Ribs and intercostal muscles'],pec:['胸大肌','Pectoralis major'],diaphragm:['膈肌','Diaphragm'],
 liver:['肝脏','Liver',3],stomach:['胃','Stomach',4],kidneys:['肾脏','Kidneys',5],intestines:['小肠','Small intestine',6],gall:['胆囊','Gallbladder'],pancreas:['胰腺','Pancreas'],spleen:['脾脏','Spleen'],colon:['结肠','Colon'], appendix:['盲肠与阑尾','Cecum and appendix'],bladder:['膀胱','Urinary bladder'],ureters:['输尿管','Ureters'],rectum:['直肠','Rectum'],
 thoracic:['胸椎','Thoracic spine'],lumbar:['腰椎','Lumbar spine'],sacrum:['骶骨与尾骨','Sacrum and coccyx'],erector:['竖脊肌','Erector spinae'],scapula:['肩胛骨','Scapula'],trapezius:['斜方肌','Trapezius'],lat:['背阔肌','Latissimus dorsi'],pelvis:['骨盆与髋关节','Pelvis and hip joint'],glutes:['臀肌','Gluteal muscles'],inguinal:['腹股沟韧带与腹股沟管','Inguinal ligament and canal'],pelvicFloor:['盆底肌','Pelvic floor muscles'],
 clavicle:['锁骨','Clavicle'],deltoid:['三角肌','Deltoid'],humerus:['肱骨','Humerus'],biceps:['肱二头肌','Biceps brachii'],triceps:['肱三头肌','Triceps brachii'],elbow:['肘关节','Elbow joint'],radius:['桡骨与尺骨','Radius and ulna'],armFlex:['前臂屈肌群','Forearm flexors'],armExt:['前臂伸肌群','Forearm extensors'],carpus:['腕骨与腕关节','Carpal bones and wrist joint'],carpalTunnel:['腕管与正中神经','Carpal tunnel and median nerve'],palm:['掌骨与屈肌腱','Metacarpals and flexor tendons'],handBack:['掌骨与伸肌腱','Metacarpals and extensor tendons'],phalanges:['指骨与指间关节','Phalanges and interphalangeal joints'],thumb:['拇指指骨与第一掌骨','Thumb phalanges and first metacarpal'],
 femur:['股骨','Femur'],quads:['股四头肌','Quadriceps femoris'],hamstrings:['腘绳肌','Hamstrings'],adductors:['大腿内收肌群','Hip adductors'],iliotibial:['髂胫束','Iliotibial tract'],patella:['髌骨','Patella'],knee:['膝关节与半月板','Knee joint and menisci'],popliteal:['腘窝','Popliteal fossa'],tibia:['胫骨与腓骨','Tibia and fibula'],tibant:['胫骨前肌','Tibialis anterior'],calf:['腓肠肌与比目鱼肌','Gastrocnemius and soleus'],achilles:['跟腱','Achilles tendon'],ankle:['踝关节与踝部韧带','Ankle joint and ankle ligaments'],calcaneus:['跟骨','Calcaneus'],foot:['跖骨与足背伸肌腱','Metatarsals and dorsal extensor tendons'],plantar:['足底筋膜','Plantar fascia'],toes:['趾骨与趾关节','Toe phalanges and toe joints'],skin:['皮肤与皮下组织','Skin and subcutaneous tissue']
};
const base={
 head:'brain',occ:'brain cervical',eye:'eyes',ear:'innerEar',temple:'brain jawbone',jaw:'jawbone',nose:'sinus',mouth:'teeth tongue',throat:'pharynx trachea thyroid',nape:'cervical trapezius',
 chest:'heart lungs sternum',ribs:'ribs lungs diaphragm',upper:'stomach liver pancreas diaphragm',navel:'intestines colon',lower:'intestines bladder',collar:'clavicle pec',scapula:'scapula trapezius',
 back:'thoracic scapula trapezius',midback:'thoracic erector lat',waist:'lumbar erector',flank:'kidneys ureters lumbar',glute:'glutes pelvis sacrum',hip:'pelvis glutes femur',
 shoulder:'deltoid clavicle scapula humerus',upperarm:'humerus biceps triceps',elbow:'elbow radius humerus',forearm:'radius armFlex armExt',wrist:'carpus carpalTunnel',hand:'palm',handback:'handBack',fingers:'phalanges',
 thigh:'femur quads hamstrings',knee:'patella knee',kneeback:'popliteal knee',shin:'tibia tibant',calf:'calf tibia',ankle:'ankle tibia',achilles:'achilles calf calcaneus',heel:'calcaneus plantar',foot:'foot toes',sole:'plantar calcaneus',skin:'skin'
};
// part id, visible label, inherited guidance, regional structures, suggested display scope, [x, y, z, facing]
// Coordinates attach to the exterior model. Left and right are always the figure's own sides.
const extra=[
 ['头面与颈部细分',[
 ['forehead','前额','head','brain','head',[0,29,34,1]],['scalp','头顶与头皮','head','skin brain','head',[0,16,10,1]],['cheek','面颊','jaw','jawbone teeth','head',[12,49,24,1],'pair'],
 ['eyelid','眼睑','eye','eyes','head',[7.5,37,29,1],'pair'],['nostril','鼻翼','nose','sinus','head',[4,50,31,1],'pair'],
 ['underjaw','颌下','jaw','jawbone tongue pharynx','head',[7,65,18,1],'pair'],['neckFront','颈前 / 甲状腺区','throat','thyroid trachea pharynx','head',[0,79,18,1]],
 ['neckSide','颈侧','throat','pharynx thyroid cervical','head',[13,82,7,1],'pair']]],
 ['胸腹九区与胸壁',[
 ['sternal','胸骨区','chest','sternum heart','torso',[0,113,25,1]],['lungChest','左右胸部','chest','lungs ribs','torso',[24,107,21,1],'pair'],
 ['breastWall','乳房 / 胸壁','ribs','breast pec ribs','torso',[24,119,20,1],'pair'],['costal','肋弓 / 胸腹交界','ribs','ribs diaphragm liver stomach','torso',[23,133,20,1],'pair'],
 ['ruq','右上腹（右季肋区）','upper','liver gall kidneys','torso',[-23,147,20,1]],['epigastric','上腹正中（上腹区）','upper','stomach liver pancreas','torso',[0,144,24,1]],
 ['luq','左上腹（左季肋区）','upper','stomach spleen kidneys','torso',[23,147,20,1]],['rlumbar','右侧腹（右腰区）','flank','colon kidneys ureters','torso',[-30,164,15,1]],
 ['umbilical','脐区','navel','intestines colon','torso',[0,168,24,1]],['llumbar','左侧腹（左腰区）','flank','colon kidneys ureters','torso',[30,164,15,1]],
 ['riliac','右下腹（右髂区）','lower','appendix intestines','torso',[-21,192,19,1]],['hypogastric','下腹正中（耻骨上区）','lower','bladder intestines','torso',[0,196,25,1]],
 ['liliac','左下腹（左髂区）','lower','colon intestines','torso',[21,192,19,1]],['groin','腹股沟','hip','inguinal pelvis','torso',[18,215,21,1],'pair']]],
 ['背部与骨盆细分',[
 ['spineT','胸椎正中','back','thoracic erector','torso',[0,113,-20,-1]],['spineL','腰椎正中','waist','lumbar erector','torso',[0,165,-20,-1]],
 ['kidneyBack','后腰两侧（肾区）','flank','kidneys erector','torso',[22,154,-20,-1],'pair'],['lowerScap','肩胛下区','scapula','scapula lat ribs','torso',[24,133,-19,-1],'pair'],
 ['sacral','骶尾部','waist','sacrum pelvis','torso',[0,217,-24,-1]],['pelvicFloor','会阴 / 盆底区','lower','pelvicFloor rectum bladder','torso',null]]],
 ['手臂与手指细分',[
 ['upperArmFront','上臂前侧','upperarm','biceps humerus','torso',null],
 ['upperArmBack','上臂后侧','upperarm','triceps humerus','torso',null],
 ['elbowFront','肘前窝','elbow','elbow biceps','torso',null],['elbowBack','肘后 / 鹰嘴区','elbow','elbow radius','torso',null],
 ['forearmFront','前臂掌侧','forearm','radius armFlex','torso',null],['forearmBack','前臂背侧','forearm','radius armExt','torso',null],
 ['wristPalm','腕掌侧','wrist','carpus carpalTunnel','torso',null],['wristBack','腕背侧','wrist','carpus armExt','torso',null],
 ['thumb','拇指','fingers','thumb','hands',null],['index','食指','fingers','phalanges','hands',null],['middle','中指','fingers','phalanges','hands',null],
 ['ring','无名指','fingers','phalanges','hands',null],['little','小指','fingers','phalanges','hands',null]]],
 ['下肢与足部细分',[
 ['thighFront','大腿前侧','thigh','quads femur','legs',[28,279,27,1],'pair'],['thighBack','大腿后侧','thigh','hamstrings femur','legs',[27,273,-12,-1],'pair'],
 ['thighInner','大腿内侧','thigh','adductors femur','legs',[12,264,13,1],'pair'],['thighOuter','大腿外侧','thigh','iliotibial femur','legs',[44,266,15,1],'pair'],
 ['patellar','髌骨区','knee','patella knee','legs',[35,312,18,1],'pair'],['shinEdge','胫骨前缘','shin','tibia tibant','legs',[40,342,13,1],'pair'],
 ['innerAnkle','内踝','ankle','ankle tibia','feet',null],['outerAnkle','外踝','ankle','ankle tibia','feet',null],
 ['instep','足背','foot','foot toes','feet',null],['bigToe','大脚趾','foot','toes','feet',null],['otherToes','其余脚趾','foot','toes','feet',null],['ball','前脚掌','sole','plantar toes','feet',null]]]
];
const boneIds={clavicle:7,scapula:8,humerus:9,radius:10,femur:11,patella:12,knee:12,tibia:13,calcaneus:14,ankle:15,lumbar:16,thoracic:17,cervical:18,sacrum:19,sternum:20,pelvis:21,jawbone:22,palm:23,handBack:23,foot:24,ribs:25,carpus:26,phalanges:27,thumb:27,toes:28,elbow:9};
for(const [k,index] of Object.entries(boneIds))structure[k][2]=index;
window.ClinicAnatomy={structure,base,extra};
})();
