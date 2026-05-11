let video;
let facemesh;
let handpose;
let predictions = [];
let handPredictions = [];
let earringImg1, earringImg2, earringImg3, earringImg4, earringImg5;
let currentEarring; // 目前應該顯示的耳環

function preload() {
  // 預先載入五種耳環圖片
  earringImg1 = loadImage('pic/acc1_ring.png');
  earringImg2 = loadImage('pic/acc2_pearl.png');
  earringImg3 = loadImage('pic/acc3_tassel.png');
  earringImg4 = loadImage('pic/acc4_jade.png');
  earringImg5 = loadImage('pic/acc5_phoenix.png');
}

function setup() {
  // 建立全螢幕大小的畫布
  createCanvas(windowWidth, windowHeight);
  
  // 呼叫攝影機擷取影像
  video = createCapture(VIDEO);
  
  // 隱藏預設的 HTML 影片元素，讓我們能完全在畫布中控制與繪製影像
  video.hide();
  
  // 初始化 ml5.facemesh 模型
  facemesh = ml5.facemesh(video, modelReady);
  
  // 監聽預測結果並將其儲存到 predictions 陣列
  facemesh.on("predict", results => {
    predictions = results;
  });
  
  // 初始化 ml5.handpose 模型
  handpose = ml5.handpose(video, () => console.log("HandPose Model Ready!"));
  handpose.on("predict", results => {
    handPredictions = results;
  });
  
  // 預設一開始顯示第一款耳環
  currentEarring = earringImg1;
}

function draw() {
  // 設定畫布背景顏色為指定的色碼 #e7c6ff
  background('#e7c6ff');
  
  // 計算要顯示的影像寬高（全螢幕畫面寬高的 50%）
  let drawWidth = windowWidth * 0.5;
  let drawHeight = windowHeight * 0.5;
  
  // 使用 push() 儲存目前的繪圖狀態，避免接下來的翻轉影響到畫布其他可能加入的元素
  push();
  
  // 將畫布的座標原點移動到視窗的正中間
  translate(windowWidth / 2, windowHeight / 2);
  
  // 將 X 軸縮放比例設為 -1，達成影像左右顛倒（鏡像）的效果
  scale(-1, 1);
  
  // 設定圖片的對齊模式為置中
  imageMode(CENTER);
  
  // 繪製攝影機影像。因為座標原點已經移到了中心，所以將 x 與 y 設為 0
  image(video, 0, 0, drawWidth, drawHeight);
  
  // 判斷手勢並切換目前的耳環
  let fingers = countFingers();
  if (fingers === 1) currentEarring = earringImg1;
  else if (fingers === 2) currentEarring = earringImg2;
  else if (fingers === 3) currentEarring = earringImg3;
  else if (fingers === 4) currentEarring = earringImg4;
  else if (fingers === 5) currentEarring = earringImg5;
  
  // 辨識並繪製耳垂
  if (predictions.length > 0) {
    // scaledMesh 包含 468 個臉部特徵點
    let keypoints = predictions[0].scaledMesh;
    
    // MediaPipe FaceMesh 中，大約靠近左右耳垂的特徵點索引為 132 與 361
    let leftEar = keypoints[132];
    let rightEar = keypoints[361];
    
    // 確保影片已載入並有寬高，再進行座標映射
    if (video.width > 0 && video.height > 0) {
      let lx = map(leftEar[0], 0, video.width, -drawWidth / 2, drawWidth / 2);
      let ly = map(leftEar[1], 0, video.height, -drawHeight / 2, drawHeight / 2);
      let rx = map(rightEar[0], 0, video.width, -drawWidth / 2, drawWidth / 2);
      let ry = map(rightEar[1], 0, video.height, -drawHeight / 2, drawHeight / 2);
      
      // 如果有圖片，則在耳垂位置畫上目前的耳環
      if (currentEarring) {
        image(currentEarring, lx, ly, 40, 40); // 左耳環
        image(currentEarring, rx, ry, 40, 40); // 右耳環
      }
    }
  }
  
  // 使用 pop() 恢復之前儲存的繪圖狀態
  pop();
}

// 監聽視窗大小改變事件，確保縮放瀏覽器時畫布能維持全螢幕
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}

// 模型載入完成的提示
function modelReady() {
  console.log("FaceMesh Model Ready!");
}

// 計算伸出的手指數量
function countFingers() {
  if (handPredictions.length === 0) return 0;
  
  let hand = handPredictions[0];
  let landmarks = hand.landmarks;
  let count = 0;
  
  // 食指、中指、無名指、小指：判斷指尖(Tip)的 Y 座標是否高於第二關節(PIP)的 Y 座標
  if (landmarks[8][1] < landmarks[6][1]) count++;   // 食指
  if (landmarks[12][1] < landmarks[10][1]) count++; // 中指
  if (landmarks[16][1] < landmarks[14][1]) count++; // 無名指
  if (landmarks[20][1] < landmarks[18][1]) count++; // 小指
  
  // 大拇指：判斷指尖到小指根部的距離，是否大於大拇指根部到小指根部的距離
  let thumbTip = landmarks[4];
  let thumbMcp = landmarks[2];
  let pinkyMcp = landmarks[17];
  if (dist(thumbTip[0], thumbTip[1], pinkyMcp[0], pinkyMcp[1]) > dist(thumbMcp[0], thumbMcp[1], pinkyMcp[0], pinkyMcp[1])) {
    count++;
  }
  
  return count;
}
