// ./src/modules/NPC/SidebarConfig/hands_layers.ts

import Layer from './Layer';

const hands_layers = {
  nnpc_hands_main: Layer.clothes('hands', 'main'),
  nnpc_hands_left: Layer.hand('left', 'main'),
  nnpc_hands_left_acc: Layer.hand('left', 'acc'),
  nnpc_hands_left_detail: Layer.hand('left', 'detail'),
  nnpc_hands_right: Layer.hand('right', 'main'),
  nnpc_hands_right_acc: Layer.hand('right', 'acc'),
  nnpc_hands_right_detail: Layer.hand('right', 'detail')
};

export default hands_layers;
