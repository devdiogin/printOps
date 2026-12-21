package br.com.diogin.printOps.component;

import org.snmp4j.CommunityTarget;
import org.snmp4j.PDU;
import org.snmp4j.Snmp;
import org.snmp4j.mp.SnmpConstants;
import org.snmp4j.smi.OID;
import org.snmp4j.smi.OctetString;
import org.snmp4j.smi.UdpAddress;
import org.snmp4j.smi.VariableBinding;
import org.snmp4j.transport.DefaultUdpTransportMapping;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class SnmpComponent {

    private static final OID TOTAL_PAGES = new OID("1.3.6.1.2.1.43.10.2.1.4.1.1");

    public long readTotalPages(String ip, String community) {
        try (Snmp snmp = new Snmp(new DefaultUdpTransportMapping())) {
            snmp.listen();

            CommunityTarget<UdpAddress> target = new CommunityTarget<>();
            target.setAddress(new UdpAddress(ip + "/161"));
            target.setCommunity(new OctetString(community));
            target.setVersion(SnmpConstants.version2c);
            target.setTimeout(2000);
            target.setRetries(2);

            PDU pdu = new PDU();
            pdu.setType(PDU.GET);
            pdu.add(new VariableBinding(TOTAL_PAGES));

            PDU response = snmp.send(pdu, target).getResponse();

            if (response == null) {
                throw new IllegalStateException("Impressora não respondeu: " + ip);
            }
            if (response.getErrorStatus() != PDU.noError) {
                throw new IllegalStateException("Erro SNMP em " + ip + ": " + response.getErrorStatusText());
            }

            VariableBinding result = response.get(0);
            if (result.isException()) {
                throw new IllegalStateException("OID não suportado em " + ip);
            }
            return result.getVariable().toLong();

        } catch (IOException e) {
            throw new IllegalStateException("Falha na comunicação SNMP com " + ip, e);
        }
    }
}
