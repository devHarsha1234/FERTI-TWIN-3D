import React from 'react';
import { ComponentInteractionProps } from './ComponentModel';
import { FrameAssembly } from './assemblies/FrameAssembly';
import { DosingAssembly } from './assemblies/DosingAssembly';
import { MixingAssembly } from './assemblies/MixingAssembly';
import { DischargeAssembly } from './assemblies/DischargeAssembly';
import { ConveyorAssembly } from './assemblies/ConveyorAssembly';
import { ElectricalAssembly } from './assemblies/ElectricalAssembly';
import { WiringAndPneumaticsAssembly } from './assemblies/WiringAndPneumaticsAssembly';
import { EngineeringDimensions } from './EngineeringDimensions';
import { TelemetrySnapshot } from '../hooks/useMachineAnimation';

interface MachineAssemblyProps {
  interaction: ComponentInteractionProps;
  telemetry: TelemetrySnapshot;
  showDimensions: boolean;
}

export const MachineAssembly: React.FC<MachineAssemblyProps> = ({
  interaction,
  telemetry,
  showDimensions,
}) => {
  return (
    <group>
      <FrameAssembly interaction={interaction} tankConfig={telemetry.tankConfig} />
      <DosingAssembly interaction={interaction} telemetry={telemetry} />
      <MixingAssembly interaction={interaction} telemetry={telemetry} />
      <DischargeAssembly interaction={interaction} telemetry={telemetry} />
      <ConveyorAssembly interaction={interaction} telemetry={telemetry} />
      <ElectricalAssembly interaction={interaction} telemetry={telemetry} />
      <WiringAndPneumaticsAssembly
        visible={interaction.showConnections && interaction.viewMode !== 'transport'}
        telemetry={telemetry}
      />
      <EngineeringDimensions visible={showDimensions} />
    </group>
  );
};
