package com.pfeproject.GoRide;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import org.springframework.scheduling.annotation.EnableAsync;

import com.pfeproject.GoRide.entities.Vehicle;
import com.pfeproject.GoRide.entities.VehicleStatus;
import com.pfeproject.GoRide.entities.UserEntity;
import com.pfeproject.GoRide.repositories.VehicleRepository;
import com.pfeproject.GoRide.repositories.UserRepo;
import com.pfeproject.GoRide.repositories.RentalContractRepository;
import com.pfeproject.GoRide.entities.RentalStatus;
import com.pfeproject.GoRide.entities.RentalContract;
import java.time.LocalDate;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
@EnableAsync
public class GoRideApplication {

	public static void main(String[] args) {
		SpringApplication.run(GoRideApplication.class, args);
	}

	@Bean
	public CommandLineRunner initData() {
		return args -> {
			System.out.println("Application GoRide démarrée en mode environnement propre.");
		};
	}
}
