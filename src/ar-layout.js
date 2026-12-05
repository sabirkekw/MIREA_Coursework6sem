import {coverSize} from './state.js';

// camera_para.dat is calibrated at 640 × 480. Never stretch a portrait
// camera frame to that aspect: it distorts both the pose and the projection.
export const TRACKING_WIDTH = 640;
export const TRACKING_HEIGHT = 480;
export const AR_SCALE = .85;
export const AR_TILT = -Math.PI / 2 + .3;

export function createPoseFilter(THREE) {
  const position=new THREE.Vector3(),rotation=new THREE.Quaternion();
  const targetPosition=new THREE.Vector3(),targetRotation=new THREE.Quaternion(),scale=new THREE.Vector3();
  const unitScale=new THREE.Vector3(1,1,1);
  let ready=false;
  return {
    reset(){ready=false;},
    update(marker,dt){
      if(!marker.visible){ready=false;return;}
      marker.matrix.decompose(targetPosition,targetRotation,scale);targetRotation.normalize();
      if(ready){const alpha=1-Math.exp(-15*dt);position.lerp(targetPosition,alpha);rotation.slerp(targetRotation,alpha);}
      else{position.copy(targetPosition);rotation.copy(targetRotation);ready=true;}
      // Averaging matrix elements can shrink/shear a rotating model. Interpolate
      // position and rotation separately and keep the marker transform rigid.
      marker.matrix.compose(position,rotation,unitScale);
      marker.matrix.decompose(marker.position,marker.quaternion,marker.scale);
    }
  };
}

export function trackingRect(videoWidth, videoHeight) {
  if (!(videoWidth > 0 && videoHeight > 0)) throw new RangeError('Video dimensions must be positive');
  const scale = Math.min(TRACKING_WIDTH / videoWidth, TRACKING_HEIGHT / videoHeight);
  const width = videoWidth * scale, height = videoHeight * scale;
  return {x:(TRACKING_WIDTH-width)/2, y:(TRACKING_HEIGHT-height)/2, width, height, scale};
}

export function arLayout(width, height, videoWidth, videoHeight) {
  const source = trackingRect(videoWidth, videoHeight);
  const displayScale = Math.max(width/videoWidth, height/videoHeight) / source.scale;
  return {
    source,
    video:coverSize(width,height,videoWidth,videoHeight),
    // The WebGL layer includes the same letterbox as the tracking frame.
    // Centering both layers places its image area exactly over the video.
    render:{width:TRACKING_WIDTH*displayScale, height:TRACKING_HEIGHT*displayScale}
  };
}
