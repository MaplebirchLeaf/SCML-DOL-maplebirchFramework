import type ToolCollection from '../../ToolCollection';
import Console from '../../ToolCollection/Console';
import TimeTravel from './Console/TimeTravel';

class DoLConsole extends Console {
  public readonly timeTravel: TimeTravel;

  public constructor(manager: ToolCollection) {
    super(manager);
    this.timeTravel = new TimeTravel(manager.core);
  }
}

export default DoLConsole;
